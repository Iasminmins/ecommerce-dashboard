using EcommerceDashboard.Models;

namespace EcommerceDashboard.Data;

public static class DataSeeder
{
    public static void Seed(AppDbContext context)
    {
        if (context.Products.Any()) return;

        var products = new List<Product>
        {
            new() { Name = "iPhone 15 Pro", Category = "Eletrônicos", Price = 7999.00m, Stock = 50, CreatedAt = DateTime.Now.AddMonths(-6) },
            new() { Name = "Samsung Galaxy S24", Category = "Eletrônicos", Price = 5499.00m, Stock = 75, CreatedAt = DateTime.Now.AddMonths(-5) },
            new() { Name = "MacBook Air M3", Category = "Computadores", Price = 12999.00m, Stock = 30, CreatedAt = DateTime.Now.AddMonths(-4) },
            new() { Name = "Dell XPS 15", Category = "Computadores", Price = 9500.00m, Stock = 25, CreatedAt = DateTime.Now.AddMonths(-4) },
            new() { Name = "AirPods Pro 2", Category = "Acessórios", Price = 1899.00m, Stock = 100, CreatedAt = DateTime.Now.AddMonths(-3) },
            new() { Name = "Sony WH-1000XM5", Category = "Acessórios", Price = 2299.00m, Stock = 60, CreatedAt = DateTime.Now.AddMonths(-3) },
            new() { Name = "iPad Pro 12.9", Category = "Tablets", Price = 10499.00m, Stock = 40, CreatedAt = DateTime.Now.AddMonths(-2) },
            new() { Name = "Samsung Tab S9", Category = "Tablets", Price = 6999.00m, Stock = 45, CreatedAt = DateTime.Now.AddMonths(-2) },
            new() { Name = "Apple Watch Series 9", Category = "Wearables", Price = 3999.00m, Stock = 80, CreatedAt = DateTime.Now.AddMonths(-1) },
            new() { Name = "Galaxy Watch 6", Category = "Wearables", Price = 2499.00m, Stock = 65, CreatedAt = DateTime.Now.AddMonths(-1) }
        };
        context.Products.AddRange(products);
        context.SaveChanges();

        var customers = new List<Customer>
        {
            new() { Name = "João Silva", Email = "joao@email.com", Phone = "(11) 99999-1111", CreatedAt = DateTime.Now.AddMonths(-6) },
            new() { Name = "Maria Santos", Email = "maria@email.com", Phone = "(11) 99999-2222", CreatedAt = DateTime.Now.AddMonths(-5) },
            new() { Name = "Pedro Oliveira", Email = "pedro@email.com", Phone = "(21) 99999-3333", CreatedAt = DateTime.Now.AddMonths(-5) },
            new() { Name = "Ana Costa", Email = "ana@email.com", Phone = "(31) 99999-4444", CreatedAt = DateTime.Now.AddMonths(-4) },
            new() { Name = "Carlos Ferreira", Email = "carlos@email.com", Phone = "(41) 99999-5555", CreatedAt = DateTime.Now.AddMonths(-4) },
            new() { Name = "Lucia Almeida", Email = "lucia@email.com", Phone = "(51) 99999-6666", CreatedAt = DateTime.Now.AddMonths(-3) },
            new() { Name = "Roberto Lima", Email = "roberto@email.com", Phone = "(61) 99999-7777", CreatedAt = DateTime.Now.AddMonths(-3) },
            new() { Name = "Fernanda Souza", Email = "fernanda@email.com", Phone = "(71) 99999-8888", CreatedAt = DateTime.Now.AddMonths(-2) },
            new() { Name = "Ricardo Mendes", Email = "ricardo@email.com", Phone = "(81) 99999-9999", CreatedAt = DateTime.Now.AddMonths(-1) },
            new() { Name = "Patricia Rocha", Email = "patricia@email.com", Phone = "(91) 99999-0000", CreatedAt = DateTime.Now.AddDays(-15) }
        };
        context.Customers.AddRange(customers);
        context.SaveChanges();

        var random = new Random(42);
        var paymentMethods = new[] { "Cartão de Crédito", "PIX", "Boleto", "Cartão de Débito" };
        var statuses = new[] { "Completed", "Completed", "Completed", "Pending", "Shipped" };

        for (int month = 5; month >= 0; month--)
        {
            int ordersThisMonth = random.Next(15, 30);
            for (int i = 0; i < ordersThisMonth; i++)
            {
                var customer = customers[random.Next(customers.Count)];
                var orderDate = DateTime.Now.AddMonths(-month).AddDays(-random.Next(0, 28));
                
                var order = new Order
                {
                    CustomerId = customer.Id,
                    OrderDate = orderDate,
                    Status = statuses[random.Next(statuses.Length)],
                    PaymentMethod = paymentMethods[random.Next(paymentMethods.Length)]
                };
                context.Orders.Add(order);
                context.SaveChanges();

                int itemCount = random.Next(1, 4);
                decimal total = 0;
                var usedProducts = new HashSet<int>();
                
                for (int j = 0; j < itemCount; j++)
                {
                    var product = products[random.Next(products.Count)];
                    if (usedProducts.Contains(product.Id)) continue;
                    usedProducts.Add(product.Id);
                    
                    var qty = random.Next(1, 3);
                    var item = new OrderItem
                    {
                        OrderId = order.Id,
                        ProductId = product.Id,
                        Quantity = qty,
                        UnitPrice = product.Price
                    };
                    total += item.Subtotal;
                    context.OrderItems.Add(item);
                }
                order.TotalAmount = total;
                customer.LastPurchaseAt = orderDate;
            }
        }
        context.SaveChanges();
    }
}
