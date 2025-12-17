using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MovieAPI.Data;
using MovieAPI.Models;

namespace MovieAPI.Controllers
{
    [Route("api/requests")]
    [ApiController]
    [Authorize]
    public class RequestsController : ControllerBase
    {
        private readonly MovieDbContext _context;

        public RequestsController(MovieDbContext context)
        {
            _context = context;
        }

        public class CreateMovieRequestDto
        {
            public string Title { get; set; } = string.Empty;
            public string? Note { get; set; }
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateMovieRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Title))
                return BadRequest("Film adı zorunludur.");

            if (!int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                return Unauthorized();

            var request = new MovieRequest
            {
                UserId = userId,
                Title = dto.Title.Trim(),
                Note = string.IsNullOrWhiteSpace(dto.Note) ? null : dto.Note.Trim(),
                Status = RequestStatus.Pending,
                CreatedAt = DateTime.UtcNow
            };

            _context.MovieRequests.Add(request);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                request.Id,
                request.Title,
                request.Note,
                request.Status,
                request.CreatedAt
            });
        }

        [HttpGet("me")]
        public async Task<IActionResult> GetMyRequests()
        {
            if (!int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                return Unauthorized();

            var items = await _context.MovieRequests
                .AsNoTracking()
                .Where(r => r.UserId == userId)
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new
                {
                    r.Id,
                    r.Title,
                    r.Note,
                    r.Status,
                    r.CreatedAt
                })
                .ToListAsync();

            return Ok(items);
        }
    }
}


