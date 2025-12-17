using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MovieAPI.Data;

namespace MovieAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class ProfileController : ControllerBase
    {
        private readonly MovieDbContext _context;
        private readonly IWebHostEnvironment _env;

        public ProfileController(MovieDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        [HttpGet("me")]
        public async Task<IActionResult> GetMe()
        {
            if (!int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                return Unauthorized();

            var user = await _context.Users
                .AsNoTracking()
                .Where(u => u.Id == userId)
                .Select(u => new { u.Username, u.Email, u.AvatarUrl })
                .FirstOrDefaultAsync();

            if (user == null) return NotFound();

            return Ok(user);
        }

        public class UpdateUsernameRequest
        {
            public string Username { get; set; } = string.Empty;
        }

        [HttpPut("username")]
        public async Task<IActionResult> UpdateUsername([FromBody] UpdateUsernameRequest request)
        {
            if (!int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                return Unauthorized();

            if (string.IsNullOrWhiteSpace(request.Username))
                return BadRequest("Kullanıcı adı boş olamaz.");

            var exists = await _context.Users.AnyAsync(u => u.Username == request.Username && u.Id != userId);
            if (exists)
                return BadRequest("Bu kullanıcı adı zaten kullanılıyor.");

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null) return NotFound();

            user.Username = request.Username.Trim();
            await _context.SaveChangesAsync();

            return Ok(new { username = user.Username });
        }

        public class ChangePasswordRequest
        {
            public string CurrentPassword { get; set; } = string.Empty;
            public string NewPassword { get; set; } = string.Empty;
        }

        [HttpPut("password")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
        {
            if (!int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                return Unauthorized();

            if (string.IsNullOrWhiteSpace(request.CurrentPassword) || string.IsNullOrWhiteSpace(request.NewPassword))
                return BadRequest("Mevcut ve yeni şifre gereklidir.");

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null) return NotFound();

            // Verify current password
            var salt = Convert.FromBase64String(user.PasswordSalt);
            var hash = Convert.FromBase64String(user.PasswordHash);
            using (var hmac = new System.Security.Cryptography.HMACSHA512(salt))
            {
                var computed = hmac.ComputeHash(System.Text.Encoding.UTF8.GetBytes(request.CurrentPassword));
                if (!computed.SequenceEqual(hash))
                {
                    return BadRequest("Mevcut şifre hatalı.");
                }
            }

            // Set new password
            using (var hmac = new System.Security.Cryptography.HMACSHA512())
            {
                user.PasswordSalt = Convert.ToBase64String(hmac.Key);
                user.PasswordHash = Convert.ToBase64String(
                    hmac.ComputeHash(System.Text.Encoding.UTF8.GetBytes(request.NewPassword))
                );
            }

            await _context.SaveChangesAsync();
            return Ok();
        }

        [HttpPost("avatar")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(10_000_000)]
        public async Task<IActionResult> UploadAvatar([FromForm] IFormFile file)
        {
            if (!int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                return Unauthorized();

            if (file == null || file.Length == 0)
                return BadRequest("Dosya bulunamadı.");

            var uploadsRoot = Path.Combine(_env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"), "uploads");
            if (!Directory.Exists(uploadsRoot))
            {
                Directory.CreateDirectory(uploadsRoot);
            }

            var fileName = $"{Guid.NewGuid()}_{Path.GetFileName(file.FileName)}";
            var savePath = Path.Combine(uploadsRoot, fileName);

            using (var stream = new FileStream(savePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            var publicUrl = $"/uploads/{fileName}";

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null) return NotFound();
            user.AvatarUrl = publicUrl;
            await _context.SaveChangesAsync();

            return Ok(new { avatarUrl = publicUrl });
        }
    }
}


