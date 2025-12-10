namespace EcommerceDashboard.Models.DTOs;

public class DashboardSummaryDto
{
    public decimal TotalSales { get; set; }
    public int TotalOrders { get; set; }
    public decimal AverageTicket { get; set; }
    public int ActiveCustomers { get; set; }
    public decimal SalesGrowth { get; set; }
    public int NewCustomers { get; set; }
}

public class SalesByPeriodDto
{
    public string Period { get; set; } = string.Empty;
    public decimal Total { get; set; }
    public int OrderCount { get; set; }
}

public class TopProductDto
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public int QuantitySold { get; set; }
    public decimal Revenue { get; set; }
}

public class CustomerActivityDto
{
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public int TotalOrders { get; set; }
    public decimal TotalSpent { get; set; }
    public DateTime LastPurchase { get; set; }
}
