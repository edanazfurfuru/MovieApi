using MovieAPI.Models;
using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

public class UserMovieStatus
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int UserId { get; set; }

    [Required]
    public int MovieId { get; set; }

    public bool IsWatched { get; set; } = false;

    // Kullanıcının bu filme verdiği puan (0-10 arası). Null ise henüz puan vermemiştir
    public double? Rating { get; set; }

    // Kullanıcının bu film için bıraktığı yorum (opsiyonel)
    public string? Comment { get; set; }

    [ForeignKey(nameof(UserId))]
    public User User { get; set; }

    [ForeignKey(nameof(MovieId))]
    public Movie Movie { get; set; }
}
