using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MovieAPI.Data;
using MovieAPI.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.ComponentModel.DataAnnotations;

namespace MovieAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly MovieDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AuthController> _logger;

        public AuthController(MovieDbContext context, IConfiguration configuration, ILogger<AuthController> logger)
        {
            _context = context;
            _configuration = configuration;
            _logger = logger;
        }

        [HttpPost("register")]
        public async Task<ActionResult<User>> Register([FromBody] RegisterRequest request)
        {
            try
            {
                _logger.LogInformation("Registering new user: {Username}", request.Username);

                if (request == null)
                {
                    _logger.LogWarning("Register request is null");
                    return BadRequest("Geçersiz kayıt isteği");
                }

                if (string.IsNullOrEmpty(request.Username) || string.IsNullOrEmpty(request.Password))
                {
                    _logger.LogWarning("Username or password is empty");
                    return BadRequest("Kullanıcı adı ve şifre gereklidir");
                }

                if (request.Password != request.ConfirmPassword)
                {
                    _logger.LogWarning("Passwords do not match");
                    return BadRequest("Şifreler eşleşmiyor");
                }

                var existingUser = await _context.Users.FirstOrDefaultAsync(u => u.Username == request.Username);
                if (existingUser != null)
                {
                    _logger.LogWarning("Username {Username} is already taken", request.Username);
                    return BadRequest("Bu kullanıcı adı zaten kullanılıyor");
                }

                var existingEmail = await _context.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
                if (existingEmail != null)
                {
                    _logger.LogWarning("Email {Email} is already registered", request.Email);
                    return BadRequest("Bu email adresi zaten kayıtlı");
                }

                CreatePasswordHash(request.Password, out byte[] passwordHash, out byte[] passwordSalt);

                var user = new User
                {
                    Username = request.Username,
                    Email = request.Email,
                    PasswordHash = Convert.ToBase64String(passwordHash),
                    PasswordSalt = Convert.ToBase64String(passwordSalt),
                    CreatedAt = DateTime.UtcNow
                };

                _context.Users.Add(user);
                await _context.SaveChangesAsync();

                _logger.LogInformation("User {Username} registered successfully", user.Username);

                var token = GenerateToken(user);

                return Ok(new AuthResponse
                {
                    Token = token,
                    Username = user.Username,
                    Email = user.Email
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error registering user {Username}", request?.Username);
                return StatusCode(500, new
                {
                    message = "Kayıt işlemi sırasında bir hata oluştu",
                    error = ex.Message,
                    stackTrace = ex.StackTrace
                });
            }
        }

        [HttpPost("login")]
        public async Task<ActionResult<User>> Login([FromBody] LoginRequest request)
        {
            try
            {
                _logger.LogInformation("Login attempt for user: {Username}", request.Username);

                if (request == null)
                {
                    _logger.LogWarning("Login request is null");
                    return BadRequest("Geçersiz giriş isteği");
                }

                var user = await _context.Users.FirstOrDefaultAsync(u => u.Username == request.Username);
                if (user == null)
                {
                    _logger.LogWarning("Login failed - user not found: {Username}", request.Username);
                    return BadRequest("Kullanıcı adı veya şifre hatalı");
                }

                var passwordHash = Convert.FromBase64String(user.PasswordHash);
                var passwordSalt = Convert.FromBase64String(user.PasswordSalt);

                if (!VerifyPasswordHash(request.Password, passwordHash, passwordSalt))
                {
                    _logger.LogWarning("Login failed - invalid password for user: {Username}", request.Username);
                    return BadRequest("Kullanıcı adı veya şifre hatalı");
                }

                _logger.LogInformation("User {Username} logged in successfully", user.Username);

                var token = GenerateToken(user);

                return Ok(new AuthResponse
                {
                    Token = token,
                    Username = user.Username,
                    Email = user.Email
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during login for user {Username}", request?.Username);
                return StatusCode(500, new
                {
                    message = "Giriş işlemi sırasında bir hata oluştu",
                    error = ex.Message,
                    stackTrace = ex.StackTrace
                });
            }
        }

        private void CreatePasswordHash(string password, out byte[] passwordHash, out byte[] passwordSalt)
        {
            using (var hmac = new HMACSHA512())
            {
                passwordSalt = hmac.Key;
                passwordHash = hmac.ComputeHash(Encoding.UTF8.GetBytes(password));
            }
        }

        private bool VerifyPasswordHash(string password, byte[] passwordHash, byte[] passwordSalt)
        {
            using (var hmac = new HMACSHA512(passwordSalt))
            {
                var computedHash = hmac.ComputeHash(Encoding.UTF8.GetBytes(password));
                return computedHash.SequenceEqual(passwordHash);
            }
        }

        private string GenerateToken(User user)
        {
            try
            {
                var tokenValue = _configuration.GetSection("AppSettings:Token").Value;
                if (string.IsNullOrEmpty(tokenValue))
                {
                    throw new InvalidOperationException("Token secret is not configured");
                }

                // Kullanıcının rollerini veritabanından çek
                var roles = _context.UserRoles
                    .Where(ur => ur.UserId == user.Id)
                    .Include(ur => ur.Role)
                    .Select(ur => ur.Role.Name)
                    .ToList();

                var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Email, user.Email)
        };

                // Roller için claim ekle
                foreach (var role in roles)
                {
                    claims.Add(new Claim(ClaimTypes.Role, role));
                }

                var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(tokenValue));
                var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha512Signature);

                var tokenDescriptor = new SecurityTokenDescriptor
                {
                    Subject = new ClaimsIdentity(claims),
                    Expires = DateTime.Now.AddDays(1),
                    SigningCredentials = creds
                };

                var tokenHandler = new JwtSecurityTokenHandler();
                var token = tokenHandler.CreateToken(tokenDescriptor);

                return tokenHandler.WriteToken(token);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating token for user {Username}", user.Username);
                throw;
            }
        }

        public class RegisterRequest
        {
            [Required]
            [StringLength(50, MinimumLength = 3)]
            public string Username { get; set; }

            [Required]
            [EmailAddress]
            public string Email { get; set; }

            [Required]
            [StringLength(100, MinimumLength = 6)]
            public string Password { get; set; }

            [Required]
            [Compare("Password")]
            public string ConfirmPassword { get; set; }
        }

        public class LoginRequest
        {
            [Required]
            public string Username { get; set; }

            [Required]
            public string Password { get; set; }
        }

        public class AuthResponse
        {
            public string Token { get; set; }
            public string Username { get; set; }
            public string Email { get; set; }
        }
    }
}
