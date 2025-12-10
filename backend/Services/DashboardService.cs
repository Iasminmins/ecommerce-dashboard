using Microsoft.EntityFrameworkCore;
using EcommerceDashboard.Data;
using EcommerceDashboard.Models.DTOs;

namespace EcommerceDashboard.Services;

public class DashboardService
{
    private readonly AppDbContext _context;

    public DashboardService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<DashboardSummaryDto> GetSummaryAsync()
    {
        var now = DateTime.Now;
        var thisMonth = new DateTime(now.Year, now.Month, 1);
        var lastMonth = thisMonth.AddMonths(-1);

        var totalSales = await _context.Orders
            .Where(o => o.Status == "Completed")
            .SumAsync(o => o.TotalAmount);

        var totalOrders = await _context.Orders.CountAsync();
        
        var averageTicket = totalOrders > 0 ? totalSales / totalOrders : 0;

        var activeCustomers = await _context.Customers
            .Where(c => c.IsActive && c.LastPurchaseAt >= now.AddMonths(-3))
            .CountAsync();

        var thisMonthSales = await _context.Orders
            .Where(o => o.OrderDate >= thisMonth && o.Status == "Completed")
            .SumAsync(o => o.TotalAmount);

        var lastMonthSales = await _context.Orders
            .Where(o => o.OrderDate >= lastMonth && o.OrderDate < thisMonth && o.Status == "Completed")
            .SumAsync(o => o.TotalAmount);

        var salesGrowth = lastMonthSales > 0 
            ? ((thisMonthSales - lastMonthSales) / lastMonthSales) * 100 
            : 0;

        var newCustomers = await _context.Customers
            .Where(c => c.CreatedAt >= thisMonth)
            .CountAsync();

        return new DashboardSummaryDto
        {
            TotalSales = totalSales,
            TotalOrders = totalOrders,
            AverageTicket = averageTicket,
            ActiveCustomers = activeCustomers,
            SalesGrowth = Math.Round(salesGrowth, 2),
            NewCustomers = newCustomers
        };
    }

    public async Task<List<SalesByPeriodDto>> GetSalesByPeriodAsync(int months = 6)
    {
        var result = new List<SalesByPeriodDto>();
        var now = DateTime.Now;

        for (int i = months - 1; i >= 0; i--)
        {
            var startDate = new DateTime(now.Year, now.Month, 1).AddMonths(-i);
            var endDate = startDate.AddMonths(1);

            var orders = await _context.Orders
                .Where(o => o.OrderDate >= startDate && o.OrderDate < endDate)
                .ToListAsync();

            result.Add(new SalesByPeriodDto
            {
                Period = startDate.ToString("MMM/yy"),
                Total = orders.Sum(o => o.TotalAmount),
                OrderCount = orders.Count
            });
        }
        return result;
    }

    public async Task<List<TopProductDto>> GetTopProductsAsync(int top = 10)
    {
        return await _context.OrderItems
            .GroupBy(oi => new { oi.ProductId, oi.Product.Name, oi.Product.Category })
            .Select(g => new TopProductDto
            {
                ProductId = g.Key.ProductId,
                ProductName = g.Key.Name,
                Category = g.Key.Category,
                QuantitySold = g.Sum(x => x.Quantity),
                Revenue = g.Sum(x => x.Quantity * x.UnitPrice)
            })
            .OrderByDescending(x => x.Revenue)
            .Take(top)
            .ToListAsync();
    }

    public async Task<List<CustomerActivityDto>> GetActiveCustomersAsync(int top = 10)
    {
        return await _context.Customers
            .Where(c => c.IsActive && c.Orders.Any())
            .Select(c => new CustomerActivityDto
            {
                CustomerId = c.Id,
                CustomerName = c.Name,
                TotalOrders = c.Orders.Count,
                TotalSpent = c.Orders.Sum(o => o.TotalAmount),
                LastPurchase = c.LastPurchaseAt ?? c.CreatedAt
            })
            .OrderByDescending(x => x.TotalSpent)
            .Take(top)
            .ToListAsync();
    }
}
