# Movie Application

This is a full-stack movie application featuring a .NET Core Web API backend and a React frontend. The application allows users to manage movies and includes authentication using JWT.

## Project Structure

- **MovieAPI**: ASP.NET Core 8 Web API backend.
- **movie-client**: React frontend application.

## Prerequisites

Before running the application, ensure you have the following installed:

- [.NET SDK 8.0](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js](https://nodejs.org/) (LTS recommended)
- [SQL Server](https://www.microsoft.com/sql-server/sql-server-downloads) or SQL Server LocalDB (often included with Visual Studio)

## Getting Started

### Backend Setup (MovieAPI)

1.  Navigate to the backend directory:
    ```bash
    cd MovieAPI
    ```

2.  **Configuration**:
    The `appsettings.json` file contains the database connection string and JWT settings. By default, it uses `(localdb)\mssqllocaldb`.

    ```json
    "ConnectionStrings": {
      "DefaultConnection": "Server=(localdb)\\mssqllocaldb;Database=MovieDb;Trusted_Connection=True;MultipleActiveResultSets=true"
    }
    ```
    Modify the connection string if you are using a different SQL Server instance.

3.  **Database Migration**:
    Initialize the database by applying Entity Framework migrations:
    ```bash
    dotnet tool install --global dotnet-ef
    dotnet ef database update
    ```
    *(Note: You may need to restart your terminal if you just installed the tool)*

4.  **Run the API**:
    ```bash
    dotnet run
    ```
    The API will start (usually on `http://localhost:5000` or `https://localhost:7001`). You can access the Swagger documentation at `/swagger`.

### Frontend Setup (movie-client)

1.  Navigate to the frontend directory:
    ```bash
    cd movie-client
    ```

2.  **Install Dependencies**:
    ```bash
    npm install
    ```

3.  **Run the Application**:
    ```bash
    npm start
    ```
    The React application will run in development mode and open in your browser at [http://localhost:3000](http://localhost:3000).

## Features

- **Authentication**: Secure user login and registration using JWT (JSON Web Tokens).
- **Movie Management**: CRUD operations for movies.
- **Image Upload**: Support for movie images.
- **API Documentation**: Integrated Swagger UI for testing API endpoints.

## Technologies Used

- **Backend**: C#, .NET 8, Entity Framework Core, SQL Server.
- **Frontend**: React, JavaScript/TypeScript.
