using MovieAPI.Data;
using MovieAPI.Models;
using System;

public static class DataSeeder
{
    public static void SeedAdminUser(MovieDbContext context)
    {
        // Role var mı kontrol et, yoksa ekle
        var adminRole = context.Roles.FirstOrDefault(r => r.Name == "Admin");
        if (adminRole == null)
        {
            adminRole = new Role { Name = "Admin" };
            context.Roles.Add(adminRole);
        }

        // Kullanıcı var mı kontrol et
        var adminUser = context.Users.FirstOrDefault(u => u.Email == "admin@example.com");
        if (adminUser == null)
        {
            adminUser = new User
            {
                Email = "admin@example.com",
                PasswordHash = "hashedpassword", // Şifreyi hashle
                // diğer alanlar
            };
            context.Users.Add(adminUser);
            context.SaveChanges();
        }

        // UserRole ilişkilendirmesi
        var userRole = context.UserRoles.FirstOrDefault(ur => ur.UserId == adminUser.Id && ur.RoleId == adminRole.Id);
        if (userRole == null)
        {
            context.UserRoles.Add(new UserRole
            {
                UserId = adminUser.Id,
                RoleId = adminRole.Id
            });
            context.SaveChanges();
        }
    }
}

