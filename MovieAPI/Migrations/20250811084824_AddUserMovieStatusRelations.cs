using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MovieAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddUserMovieStatusRelations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_UserMovieStatuses_Movies_MovieId1",
                table: "UserMovieStatuses");

            migrationBuilder.DropForeignKey(
                name: "FK_UserMovieStatuses_Users_UserId1",
                table: "UserMovieStatuses");

            migrationBuilder.DropIndex(
                name: "IX_UserMovieStatuses_MovieId1",
                table: "UserMovieStatuses");

            migrationBuilder.DropIndex(
                name: "IX_UserMovieStatuses_UserId1",
                table: "UserMovieStatuses");

            migrationBuilder.DropColumn(
                name: "MovieId1",
                table: "UserMovieStatuses");

            migrationBuilder.DropColumn(
                name: "UserId1",
                table: "UserMovieStatuses");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "MovieId1",
                table: "UserMovieStatuses",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UserId1",
                table: "UserMovieStatuses",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserMovieStatuses_MovieId1",
                table: "UserMovieStatuses",
                column: "MovieId1");

            migrationBuilder.CreateIndex(
                name: "IX_UserMovieStatuses_UserId1",
                table: "UserMovieStatuses",
                column: "UserId1");

            migrationBuilder.AddForeignKey(
                name: "FK_UserMovieStatuses_Movies_MovieId1",
                table: "UserMovieStatuses",
                column: "MovieId1",
                principalTable: "Movies",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_UserMovieStatuses_Users_UserId1",
                table: "UserMovieStatuses",
                column: "UserId1",
                principalTable: "Users",
                principalColumn: "Id");
        }
    }
}
