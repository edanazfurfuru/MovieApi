using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MovieAPI.Data;
using MovieAPI.Models;

namespace MovieAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class UsersController : ControllerBase
    {
        private readonly MovieDbContext _context;

        public UsersController(MovieDbContext context)
        {
            _context = context;
        }

        // Tüm kullanıcıları ve rollerini getir (tek rol varsa FirstOrDefault ile alınır)
        [HttpGet]
        public async Task<IActionResult> GetUsersWithRoles()
        {
            var users = await _context.Users
                .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
                .Select(u => new
                {
                    u.Id,
                    u.Username,
                    u.Email,
                    Role = u.UserRoles.Select(ur => ur.Role.Name).FirstOrDefault()
                })
                .ToListAsync();

            return Ok(users);
        }

        // Belirli kullanıcıya rol ata
        [HttpPost("{userId}/add-role")]
        public async Task<IActionResult> AddRoleToUser(int userId, [FromBody] string roleName)
        {
            var user = await _context.Users
                .Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null)
                return NotFound("Kullanıcı bulunamadı");

            var role = await _context.Roles.FirstOrDefaultAsync(r => r.Name == roleName);
            if (role == null)
                return NotFound("Rol bulunamadı");

            if (user.UserRoles.Any(ur => ur.RoleId == role.Id))
                return BadRequest("Kullanıcının zaten bu rolü var");

            user.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = role.Id });
            await _context.SaveChangesAsync();

            return Ok("Rol başarıyla eklendi");
        }

        // Kullanıcıdan rol sil
        [HttpPost("{userId}/remove-role")]
        public async Task<IActionResult> RemoveRoleFromUser(int userId, [FromBody] string roleName)
        {
            var userRole = await _context.UserRoles
                .Include(ur => ur.Role)
                .FirstOrDefaultAsync(ur => ur.UserId == userId && ur.Role.Name == roleName);

            if (userRole == null)
                return NotFound("Kullanıcı bu role sahip değil");

            _context.UserRoles.Remove(userRole);
            await _context.SaveChangesAsync();

            return Ok("Rol başarıyla silindi");
        }

        // Kullanıcı rolleri toplu güncelleme (Admin Panel için)
        [HttpPut("update-roles")]
        public async Task<IActionResult> UpdateUserRoles([FromBody] List<UserRoleUpdateDto> updates)
        {
            foreach (var update in updates)
            {
                var user = await _context.Users
                    .Include(u => u.UserRoles)
                    .FirstOrDefaultAsync(u => u.Id == update.UserId);

                if (user == null)
                    continue;

                // Mevcut rolleri temizle
                user.UserRoles.Clear();

                var role = await _context.Roles.FirstOrDefaultAsync(r => r.Name == update.Role);
                if (role != null)
                {
                    user.UserRoles.Add(new UserRole
                    {
                        UserId = user.Id,
                        RoleId = role.Id
                    });
                }
            }

            await _context.SaveChangesAsync();
            return Ok("Roller güncellendi.");
        }
    }

    // DTO
    public class UserRoleUpdateDto
    {
        public int UserId { get; set; }
        public string Role { get; set; } = string.Empty;
    }
}
