using Microsoft.EntityFrameworkCore;
using MovieAPI.Models;

namespace MovieAPI.Data
{
    public class MovieDbContext : DbContext
    {
        public MovieDbContext(DbContextOptions<MovieDbContext> options)
            : base(options)
        {
        }

        public DbSet<Movie> Movies { get; set; }
        public DbSet<Category> Categories { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<Role> Roles { get; set; }
        public DbSet<UserRole> UserRoles { get; set; }
        public DbSet<UserMovieStatus> UserMovieStatuses { get; set; }
        public DbSet<MovieRequest> MovieRequests { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Benzersiz kullanıcı adı ve email
            modelBuilder.Entity<User>()
                .HasIndex(u => u.Username)
                .IsUnique();

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique();

            // UserRole için composite key ve ilişkiler
            modelBuilder.Entity<UserRole>()
                .HasKey(ur => new { ur.UserId, ur.RoleId });

            modelBuilder.Entity<UserRole>()
                .HasOne(ur => ur.User)
                .WithMany(u => u.UserRoles)
                .HasForeignKey(ur => ur.UserId);

            modelBuilder.Entity<UserRole>()
                .HasOne(ur => ur.Role)
                .WithMany(r => r.UserRoles)
                .HasForeignKey(ur => ur.RoleId);

            // UserMovieStatus benzersiz index ve ilişkiler
            modelBuilder.Entity<UserMovieStatus>()
     .HasIndex(ums => new { ums.UserId, ums.MovieId })
     .IsUnique();

            modelBuilder.Entity<UserMovieStatus>()
                .HasOne(ums => ums.User)
                .WithMany(u => u.UserMovieStatuses) // User modelinde eklenmeli
                .HasForeignKey(ums => ums.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<UserMovieStatus>()
                .HasOne(ums => ums.Movie)
                .WithMany(m => m.UserMovieStatuses) // Movie modelinde eklenmeli
                .HasForeignKey(ums => ums.MovieId)
                .OnDelete(DeleteBehavior.Cascade);

            // MovieRequest ilişkiler
            modelBuilder.Entity<MovieRequest>()
                .HasOne(mr => mr.User)
                .WithMany(u => u.MovieRequests)
                .HasForeignKey(mr => mr.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<MovieRequest>()
                .HasIndex(mr => mr.CreatedAt);

            // Movies.Title için benzersiz index
            modelBuilder.Entity<Movie>()
                .HasIndex(m => m.Title)
                .IsUnique();

        }
    }
}
