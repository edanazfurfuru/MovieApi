using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MovieAPI.Data;
using MovieAPI.Models;
using System.Text.RegularExpressions;
using System.Globalization;
using Microsoft.AspNetCore.Authorization;

namespace MovieAPI.Controllers
{
    [Route("api/categories")]
    [ApiController]
    public class CategoriesController : ControllerBase
    {
        private readonly MovieDbContext _context;

        public CategoriesController(MovieDbContext context)
        {
            _context = context;
        }

        // POST: api/categories
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<Category>> PostCategory([FromBody] Category category)
        {
            if (category == null || string.IsNullOrWhiteSpace(category.Name))
            {
                return BadRequest("Kategori adı zorunludur");
            }

            category.Slug = string.IsNullOrWhiteSpace(category.Slug)
                ? GenerateSlug(category.Name)
                : GenerateSlug(category.Slug);

            _context.Categories.Add(category);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetCategoryBySlug), new { slug = category.Slug }, category);
        }

        // PUT: api/categories/{id}
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> PutCategory(int id, [FromBody] Category category)
        {
            var existing = await _context.Categories.FindAsync(id);
            if (existing == null)
            {
                return NotFound();
            }

            if (!string.IsNullOrWhiteSpace(category.Name))
            {
                existing.Name = category.Name.Trim();
            }
            // Slug'ı verilen değerden ya da isimden üret
            if (!string.IsNullOrWhiteSpace(category.Slug))
            {
                existing.Slug = GenerateSlug(category.Slug);
            }
            else if (!string.IsNullOrWhiteSpace(category.Name))
            {
                existing.Slug = GenerateSlug(existing.Name);
            }

            await _context.SaveChangesAsync();
            return NoContent();
        }

        // DELETE: api/categories/{id}
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteCategory(int id)
        {
            var existing = await _context.Categories.FindAsync(id);
            if (existing == null)
            {
                return NotFound();
            }

            var hasMovies = await _context.Movies.AnyAsync(m => m.CategoryId == id);
            if (hasMovies)
            {
                return BadRequest("Bu kategoriye bağlı filmler olduğu için silinemez.");
            }

            _context.Categories.Remove(existing);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        // GET: api/Categories
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Category>>> GetCategories()
        {
            var categories = await _context.Categories
                .Select(c => new
                {
                    c.Id,
                    c.Name,
                    c.Slug,
                    MovieCount = _context.Movies.Count(m => m.CategoryId == c.Id)
                })
                .ToListAsync();

            return Ok(categories);
        }

        // GET: api/Categories/FixSlugs
        [Authorize(Roles = "Admin")]
        [HttpGet("FixSlugs")]
        public async Task<ActionResult> FixSlugs()
        {
            try
            {
                var categories = await _context.Categories.ToListAsync();
                bool hasChanges = false;

                foreach (var category in categories)
                {
                    var newSlug = GenerateSlug(category.Name);
                    if (category.Slug != newSlug)
                    {
                        category.Slug = newSlug;
                        hasChanges = true;
                    }
                }

                if (hasChanges)
                {
                    await _context.SaveChangesAsync();
                }

                // Return updated categories
                var updatedCategories = await _context.Categories
                    .Select(c => new
                    {
                        c.Id,
                        c.Name,
                        c.Slug,
                        MovieCount = _context.Movies.Count(m => m.CategoryId == c.Id)
                    })
                    .ToListAsync();

                return Ok(new 
                { 
                    message = "Tüm kategori slug'ları güncellendi",
                    categories = updatedCategories
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = "Slug'lar güncellenirken hata oluştu", details = ex.Message });
            }
        }

        // GET: api/Categories/byslug/{slug}
        [HttpGet("byslug/{slug}")]
        public async Task<ActionResult<Category>> GetCategoryBySlug(string slug)
        {
            var category = await _context.Categories
                .FirstOrDefaultAsync(c => c.Slug == slug);

            if (category == null)
            {
                return NotFound($"Kategori bulunamadı: {slug}");
            }

            // Get total movie count for this category
            var movieCount = await _context.Movies.CountAsync(m => m.CategoryId == category.Id);

            // Create anonymous object with category and movie count
            var result = new
            {
                id = category.Id,
                name = category.Name,
                slug = category.Slug,
                movieCount = movieCount
            };

            return Ok(result);
        }

        // GET: api/Categories/byslug/{slug}/movies
        [HttpGet("byslug/{slug}/movies")]
        public async Task<ActionResult> GetMoviesByCategorySlugPaged(string slug, int page = 1, int pageSize = 2)
        {
            if (page <= 0) page = 1;
            if (pageSize <= 0) pageSize = 2;

            var category = await _context.Categories
                .FirstOrDefaultAsync(c => c.Slug == slug);

            if (category == null)
                return NotFound($"Kategori bulunamadı: {slug}");

            var query = _context.Movies
                .Include(m => m.Category)  // Include category information
                .Where(m => m.CategoryId == category.Id)
                .OrderByDescending(m => m.Rating ?? 0.0);  // Highest rated first

            var totalMovies = await query.CountAsync();
            var movies = await query
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return Ok(new
            {
                data = movies,
                totalCount = totalMovies,
                currentPage = page,
                totalPages = (int)Math.Ceiling(totalMovies / (double)pageSize)
            });
        }

        private string GenerateSlug(string name)
        {
            if (string.IsNullOrEmpty(name))
                return string.Empty;

            // Türkçe karakterleri dönüştür
            var turkishChars = new Dictionary<char, char>
            {
                {'İ', 'i'},
                {'I', 'i'},
                {'ı', 'i'},
                {'Ğ', 'g'},
                {'ğ', 'g'},
                {'Ü', 'u'},
                {'ü', 'u'},
                {'Ş', 's'},
                {'ş', 's'},
                {'Ö', 'o'},
                {'ö', 'o'},
                {'Ç', 'c'},
                {'ç', 'c'}
            };

            // Önce Türkçe karakterleri dönüştür
            var slug = new string(name.Select(c => turkishChars.ContainsKey(c) ? turkishChars[c] : c).ToArray());

            // Sonra diğer işlemleri yap
            slug = slug.ToLower();
            slug = Regex.Replace(slug, @"[^a-z0-9\s-]", ""); // Sadece harf, rakam, boşluk ve tire bırak
            slug = slug.Trim(); // Başındaki ve sonundaki boşlukları temizle
            slug = Regex.Replace(slug, @"\s+", "-"); // Boşlukları tire ile değiştir
            slug = Regex.Replace(slug, @"-+", "-"); // Birden fazla tireyi tek tireye indir
            slug = slug.Trim('-'); // Başındaki ve sonundaki tireleri temizle

            return slug;
        }

        // GET: api/categories/fix-names
        [Authorize(Roles = "Admin")]
        [HttpGet("fix-names")]
        public async Task<ActionResult> FixCategoryNames()
        {
            try
            {
                var categories = await _context.Categories.ToListAsync();
                var changes = new List<string>();

                foreach (var category in categories)
                {
                    // Kategori adının ilk harfini büyük, diğerlerini küçük yap
                    var words = category.Name.Split(' ');
                    var correctedName = string.Join(" ", words.Select(word => 
                        CultureInfo.CurrentCulture.TextInfo.ToTitleCase(word.ToLower())
                    ));

                    if (category.Name != correctedName)
                    {
                        var oldName = category.Name;
                        category.Name = correctedName;
                        category.Slug = GenerateSlug(correctedName);
                        changes.Add($"{oldName} -> {category.Name}");
                    }
                }

                if (changes.Any())
                {
                    await _context.SaveChangesAsync();
                }

                // Güncellenmiş kategorileri döndür
                var updatedCategories = await _context.Categories
                    .Select(c => new
                    {
                        c.Id,
                        c.Name,
                        c.Slug,
                        MovieCount = _context.Movies.Count(m => m.CategoryId == c.Id)
                    })
                    .ToListAsync();

                return Ok(new 
                { 
                    message = "Kategori isimleri güncellendi",
                    changes = changes,
                    categories = updatedCategories
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { error = "Kategori isimleri güncellenirken hata oluştu", details = ex.Message });
            }
        }

        // GET: api/categories/test
        [HttpGet("test")]
        public async Task<ActionResult> TestEFConnection()
        {
            try
            {
                // Tüm kategorileri oku
                var categories = await _context.Categories
                    .Select(c => new
                    {
                        c.Id,
                        c.Name,
                        c.Slug,
                        MovieCount = _context.Movies.Count(m => m.CategoryId == c.Id)
                    })
                    .ToListAsync();

                // Tüm filmleri oku
                var movies = await _context.Movies
                    .Include(m => m.Category)
                    .Select(m => new
                    {
                        m.Id,
                        m.Title,
                        m.CategoryId,
                        CategoryName = m.Category.Name
                    })
                    .ToListAsync();

                return Ok(new
                {
                    message = "Veritabanı bağlantısı başarılı",
                    databaseInfo = new
                    {
                        categoryCount = categories.Count,
                        movieCount = movies.Count
                    },
                    categories = categories,
                    movies = movies
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new
                {
                    error = "Veritabanı bağlantısı test edilirken hata oluştu",
                    details = ex.Message,
                    stackTrace = ex.StackTrace
                });
            }
        }
    }
}
