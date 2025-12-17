using System.ComponentModel.DataAnnotations;

namespace MovieAPI.Models
{
    public class User
    {
        public int Id { get; set; }

        [Required]
        [StringLength(50)]
        public string Username { get; set; }

        [Required]
        [EmailAddress]
        [StringLength(100)]
        public string Email { get; set; }

        [Required]
        public string PasswordHash { get; set; }

        [Required]
        public string PasswordSalt { get; set; }

        public string? AvatarUrl { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();//burayı sor
     
        public ICollection<UserMovieStatus> UserMovieStatuses { get; set; }
        public ICollection<MovieRequest> MovieRequests { get; set; } = new List<MovieRequest>();

    }
}
