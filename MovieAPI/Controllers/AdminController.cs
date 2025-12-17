using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MovieAPI.Data;
using MovieAPI.Models;

namespace MovieAPI.Controllers
{
    [Route("api/admin")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class AdminController : ControllerBase
    {
        private readonly MovieDbContext _context;

        public AdminController(MovieDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Returns admin dashboard stats: total users, top watched movies and categories.
        /// </summary>
        [HttpGet("stats")]
        public async Task<IActionResult> GetStats([FromQuery] int top = 5)
        {
            if (top <= 0) top = 5;

            var userCount = await _context.Users.CountAsync();

            // Top movies by watched count
            var movieCounts = await _context.UserMovieStatuses
                .Where(ums => ums.IsWatched)
                .GroupBy(ums => ums.MovieId)
                .Select(g => new { MovieId = g.Key, Count = g.Count() })
                .OrderByDescending(x => x.Count)
                .Take(top)
                .ToListAsync();

            var movieIds = movieCounts.Select(x => x.MovieId).ToList();
            var movies = await _context.Movies
                .Include(m => m.Category)
                .Where(m => movieIds.Contains(m.Id))
                .ToListAsync();

            var topMovies = movieCounts
                .Join(movies,
                    mc => mc.MovieId,
                    m => m.Id,
                    (mc, m) => new
                    {
                        id = m.Id,
                        title = m.Title,
                        categoryId = m.CategoryId,
                        categoryName = m.Category != null ? m.Category.Name : null,
                        watchCount = mc.Count
                    })
                .OrderByDescending(x => x.watchCount)
                .ToList();

            // Top categories by watched count
            var categoryCounts = await _context.UserMovieStatuses
                .Where(ums => ums.IsWatched)
                .Join(_context.Movies,
                    ums => ums.MovieId,
                    m => m.Id,
                    (ums, m) => new { m.CategoryId })
                .Where(x => x.CategoryId.HasValue)
                .GroupBy(x => x.CategoryId!.Value)
                .Select(g => new { CategoryId = g.Key, Count = g.Count() })
                .OrderByDescending(x => x.Count)
                .Take(top)
                .ToListAsync();

            var categoryIds = categoryCounts.Select(x => x.CategoryId).ToList();
            var categories = await _context.Categories
                .Where(c => categoryIds.Contains(c.Id))
                .ToListAsync();

            var topCategories = categoryCounts
                .Join(categories,
                    cc => cc.CategoryId,
                    c => c.Id,
                    (cc, c) => new { id = c.Id, name = c.Name, watchCount = cc.Count })
                .OrderByDescending(x => x.watchCount)
                .ToList();

            return Ok(new
            {
                userCount,
                topMovies,
                topCategories
            });
        }

        [HttpGet("requests")]
        public async Task<IActionResult> GetRequests()
        {
            var items = await _context.MovieRequests
                .Include(r => r.User)
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new
                {
                    r.Id,
                    r.Title,
                    r.Note,
                    r.Status,
                    r.CreatedAt,
                    userId = r.UserId,
                    username = r.User.Username
                })
                .ToListAsync();

            return Ok(items);
        }

        public class UpdateRequestStatusDto
        {
            public RequestStatus Status { get; set; }
        }

        [HttpPut("requests/{id}/status")]
        public async Task<IActionResult> UpdateRequestStatus(int id, [FromBody] UpdateRequestStatusDto dto)
        {
            var req = await _context.MovieRequests.FirstOrDefaultAsync(r => r.Id == id);
            if (req == null) return NotFound();

            req.Status = dto.Status;
            await _context.SaveChangesAsync();

            return Ok(new { req.Id, req.Status });
        }
    }
}


