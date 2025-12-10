using Microsoft.AspNetCore.Mvc;
using EcommerceDashboard.Services;

namespace EcommerceDashboard.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DashboardController : ControllerBase
{
    private readonly DashboardService _dashboardService;

    public DashboardController(DashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var summary = await _dashboardService.GetSummaryAsync();
        return Ok(summary);
    }

    [HttpGet("sales-by-period")]
    public async Task<IActionResult> GetSalesByPeriod([FromQuery] int months = 6)
    {
        var sales = await _dashboardService.GetSalesByPeriodAsync(months);
        return Ok(sales);
    }

    [HttpGet("top-products")]
    public async Task<IActionResult> GetTopProducts([FromQuery] int top = 10)
    {
        var products = await _dashboardService.GetTopProductsAsync(top);
        return Ok(products);
    }

    [HttpGet("active-customers")]
    public async Task<IActionResult> GetActiveCustomers([FromQuery] int top = 10)
    {
        var customers = await _dashboardService.GetActiveCustomersAsync(top);
        return Ok(customers);
    }
}
