using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MovieAPI.Data;
using MovieAPI.Models;
using MovieAPI.DTOs;

namespace MovieAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class MoviesController : ControllerBase
    {
        private readonly MovieDbContext _context;

        private readonly IWebHostEnvironment _env;
        public MoviesController(MovieDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        private static string NormalizeTitleForCompare(string title)
        {
            // Minimal, SQL-translatable normalization mirror (we'll reproduce with Replace in queries)
            var t = (title ?? string.Empty).Trim();
            t = t.Replace("İ", "I");
            t = t.ToLower();
            t = t
                .Replace("ı", "i")
                .Replace("ğ", "g")
                .Replace("ü", "u")
                .Replace("ş", "s")
                .Replace("ö", "o")
                .Replace("ç", "c")
                .Replace(" ", "")
                .Replace("-", "")
                .Replace("_", "")
                .Replace("'", "")
                .Replace(".", "")
                .Replace(",", "")
                .Replace(":", "")
                .Replace(";", "")
                .Replace("/", "")
                .Replace("\\", "");
            return t;
        }

        // GET: api/Movies
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Movie>>> GetMovies()
        {
            return await _context.Movies
                .Include(m => m.Category)
                .OrderByDescending(m => m.Rating ?? 0.0)
                .ToListAsync();
        }

        // GET: api/Movies/bycategory/5
        [HttpGet("bycategory/{categoryId:int}")]
        public async Task<ActionResult<IEnumerable<Movie>>> GetMoviesByCategory(int categoryId)
        {
            var movies = await _context.Movies
                .Where(m => m.CategoryId == categoryId)
                .Include(m => m.Category)
                .OrderByDescending(m => m.Rating ?? 0.0)
                .ToListAsync();

            if (!movies.Any())
            {
                return NotFound("Bu kategoride film bulunamadı.");
            }

            return movies;
        }

        // GET: api/Movies/5
        [HttpGet("{id:int}")]
        public async Task<ActionResult<Movie>> GetMovie(int id)
        {
            var movie = await _context.Movies
                .Include(m => m.Category)
                .FirstOrDefaultAsync(m => m.Id == id);

            if (movie == null)
            {
                return NotFound();
            }

            return movie;
        }

        // POST: api/Movies
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<Movie>> PostMovie(Movie movie)
        {
            var inputTitle = (movie.Title ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(inputTitle))
            {
                return BadRequest("Film başlığı zorunludur.");
            }

            var normalizedInput = NormalizeTitleForCompare(inputTitle);

            var exists = await _context.Movies
                .Select(m => new
                {
                    m.Id,
                    Normalized = ((m.Title ?? string.Empty).Trim())
                        .Replace("İ", "I")
                        .ToLower()
                        .Replace("ı", "i")
                        .Replace("ğ", "g")
                        .Replace("ü", "u")
                        .Replace("ş", "s")
                        .Replace("ö", "o")
                        .Replace("ç", "c")
                        .Replace(" ", "")
                        .Replace("-", "")
                        .Replace("_", "")
                        .Replace("'", "")
                        .Replace(".", "")
                        .Replace(",", "")
                        .Replace(":", "")
                        .Replace(";", "")
                        .Replace("/", "")
                        .Replace("\\", "")
                })
                .AnyAsync(x => x.Normalized == normalizedInput);
            if (exists)
            {
                return Conflict("Bu başlıkta bir film zaten mevcut.");
            }

            movie.Title = inputTitle;
            _context.Movies.Add(movie);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetMovie), new { id = movie.Id }, movie);
        }

        // POST: api/Movies/upload
        [Authorize(Roles = "Admin")]
        [HttpPost("upload")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(10_000_000)] // 10MB
        public async Task<IActionResult> UploadImage([FromForm] IFormFile file)
        {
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
            return Ok(new { imageUrl = publicUrl });
        }

        // Preflight için OPTIONS desteği (CORS)
        [HttpOptions("upload")]
        public IActionResult UploadImageOptions()
        {
            return Ok();
        }

        // PUT: api/Movies/5
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> PutMovie(int id, Movie movie)
        {
            if (id != movie.Id)
            {
                return BadRequest();
            }

            var inputTitle = (movie.Title ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(inputTitle))
            {
                return BadRequest("Film başlığı zorunludur.");
            }

            var normalizedInput = NormalizeTitleForCompare(inputTitle);

            var duplicateExists = await _context.Movies
                .Where(m => m.Id != id)
                .Select(m => new
                {
                    m.Id,
                    Normalized = ((m.Title ?? string.Empty).Trim())
                        .Replace("İ", "I")
                        .ToLower()
                        .Replace("ı", "i")
                        .Replace("ğ", "g")
                        .Replace("ü", "u")
                        .Replace("ş", "s")
                        .Replace("ö", "o")
                        .Replace("ç", "c")
                        .Replace(" ", "")
                        .Replace("-", "")
                        .Replace("_", "")
                        .Replace("'", "")
                        .Replace(".", "")
                        .Replace(",", "")
                        .Replace(":", "")
                        .Replace(";", "")
                        .Replace("/", "")
                        .Replace("\\", "")
                })
                .AnyAsync(x => x.Normalized == normalizedInput);
            if (duplicateExists)
            {
                return Conflict("Bu başlıkta bir film zaten mevcut.");
            }

            movie.Title = inputTitle;
            _context.Entry(movie).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!MovieExists(id))
                {
                    return NotFound();
                }
                else
                {
                    throw;
                }
            }

            return NoContent();
        }

        // DELETE: api/Movies/5
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteMovie(int id)
        {
            var movie = await _context.Movies.FindAsync(id);
            if (movie == null)
            {
                return NotFound();
            }

            _context.Movies.Remove(movie);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool MovieExists(int id)
        {
            return _context.Movies.Any(e => e.Id == id);
        }

        // İzleme listesine film ekleme
      

        // İzleme listesinden izlenen filmleri getir
        [Authorize]
        [HttpPost("watched/{movieId:int}")]
        public async Task<IActionResult> MarkAsWatched(int movieId)
        {
            if (!int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                return Unauthorized();

            var userMovie = await _context.UserMovieStatuses
                .FirstOrDefaultAsync(ums => ums.UserId == userId && ums.MovieId == movieId);

            if (userMovie == null)
            {
                userMovie = new UserMovieStatus
                {
                    UserId = userId,
                    MovieId = movieId,
                    IsWatched = true
                };
                _context.UserMovieStatuses.Add(userMovie);
            }
            else
            {
                userMovie.IsWatched = true;
                _context.UserMovieStatuses.Update(userMovie);
            }

            await _context.SaveChangesAsync();
            return Ok();

        }
        [Authorize]
        [HttpGet("watched")]
        public async Task<ActionResult<IEnumerable<Movie>>> GetWatchedMovies()
        {
            // string'ten int'e dönüştürme
            if (!int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                return Unauthorized();

            // Kullanıcının izlediği film ID'lerini al
            var watchedMovieIds = await _context.UserMovieStatuses
                .Where(ums => ums.UserId == userId && ums.IsWatched)
                .Select(ums => ums.MovieId)
                .ToListAsync();

            // Bu ID'lere karşılık gelen filmleri getir
            var movies = await _context.Movies
                .Where(m => watchedMovieIds.Contains(m.Id))
                .Include(m => m.Category) // İstersen Category dahil et
                .OrderByDescending(m => m.Rating ?? 0.0)
                .ToListAsync();

            return movies;
        }

        // Kullanıcının bir filme puan vermesi (opsiyonel yorum ile birlikte)
        [Authorize]
        [HttpPost("{movieId:int}/rate")]
        public async Task<IActionResult> RateMovie(int movieId, [FromBody] RateMovieRequest request)
        {
            if (request == null)
            {
                return BadRequest("Geçersiz istek gövdesi.");
            }

            var rating = request.Rating;
            if (rating.HasValue && (rating.Value < 0 || rating.Value > 10))
            {
                return BadRequest("Puan 0 ile 10 arasında olmalıdır.");
            }

            if (!rating.HasValue && string.IsNullOrWhiteSpace(request.Comment))
            {
                return BadRequest("Puan ya da yorumdan en az biri olmalıdır.");
            }

            if (!int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out int userId))
                return Unauthorized();

            var movie = await _context.Movies
                .Include(m => m.UserMovieStatuses)
                .FirstOrDefaultAsync(m => m.Id == movieId);

            if (movie == null)
            {
                return NotFound();
            }

            var userMovie = await _context.UserMovieStatuses
                .FirstOrDefaultAsync(ums => ums.UserId == userId && ums.MovieId == movieId);

            if (userMovie == null)
            {
                userMovie = new UserMovieStatus
                {
                    UserId = userId,
                    MovieId = movieId,
                    IsWatched = true,
                    Rating = rating,
                    Comment = string.IsNullOrWhiteSpace(request.Comment) ? null : request.Comment.Trim()
                };
                _context.UserMovieStatuses.Add(userMovie);
            }
            else
            {
                userMovie.IsWatched = true;
                if (rating.HasValue)
                {
                    userMovie.Rating = rating;
                }
                userMovie.Comment = string.IsNullOrWhiteSpace(request.Comment) ? null : request.Comment.Trim();
                _context.UserMovieStatuses.Update(userMovie);
            }

            await _context.SaveChangesAsync();

            if (rating.HasValue)
            {
                var ratings = await _context.UserMovieStatuses
                    .Where(ums => ums.MovieId == movieId && ums.Rating.HasValue)
                    .Select(ums => ums.Rating!.Value)
                    .ToListAsync();

                movie.Rating = ratings.Count > 0 ? ratings.Average() : 0.0;
                await _context.SaveChangesAsync();
            }

            return Ok(new { averageRating = movie.Rating });
        }

        // Belirli bir filmin yorumlarını (kullanıcı adıyla) getir
        [Authorize]
        [HttpGet("{movieId:int}/comments")]
        public async Task<IActionResult> GetComments(int movieId)
        {
            var comments = await _context.UserMovieStatuses
                .Where(ums => ums.MovieId == movieId && !string.IsNullOrEmpty(ums.Comment))
                .Include(ums => ums.User)
                .OrderByDescending(ums => ums.Id)
                .Select(ums => new { username = ums.User.Username, comment = ums.Comment, rating = ums.Rating })
                .ToListAsync();

            return Ok(comments);
        }

    }
}

