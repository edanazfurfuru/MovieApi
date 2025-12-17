using MovieAPI.Models;
using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MovieAPI.Models
{
    public class Movie
    {
        public int Id { get; set; }

        [Required]
        [StringLength(100)]
        public string Title { get; set; } = string.Empty;

        [StringLength(500)]
        public string? Description { get; set; }

        public int? ReleaseYear { get; set; }        // ✅ int? yaptık
        [StringLength(50)]
        public string? Director { get; set; }        // ✅ string? yaptık

        public double? Rating { get; set; }          // ✅ double? yaptık
        public double? ImdbRating { get; set; }
        public string? ImageUrl { get; set; }

        public int? CategoryId { get; set; }         // ✅ int? yaptık
        [ForeignKey("CategoryId")]
        public Category? Category { get; set; }
        public ICollection<UserMovieStatus> UserMovieStatuses { get; set; }

    }
}