using BCrypt.Net;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;
using RouteTracker.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Route = RouteTracker.Models.Route;

namespace RouteTracker.Services
{

    public class UserService
    {
        private readonly IMongoCollection<User> _usersCollection;
        private readonly IMongoCollection<Route> _routesCollection;

        public UserService(IMongoDatabase database)
        {
            _usersCollection = database.GetCollection<User>("users");
            _routesCollection = database.GetCollection<Route>("routes");
        }

        public async Task RegisterAsync(User user)
        {
            var existingUser = await _usersCollection.Find(u =>
                u.Username == user.Username || u.Email == user.Email).FirstOrDefaultAsync();

            if (existingUser != null)
                throw new Exception("User already exists.");

            user.Password = BCrypt.Net.BCrypt.HashPassword(user.Password);
            await _usersCollection.InsertOneAsync(user);
        }        
        
        public async Task<UserDto?> LoginAsync(string email, string password)
        {
            var user = await _usersCollection
                                 .Find(u => u.Email == email)
                                 .FirstOrDefaultAsync();

            if (user == null)
                return null;

            bool isPasswordCorrect = BCrypt.Net.BCrypt.Verify(password, user.Password);

            if (isPasswordCorrect)
            {
                var user_dto = MapToDto(user);
                return user_dto;
            }
                
            return null;
        }

        public async Task<UserDto?> GetUserByIdAsync(string id)
        {
            var user = await _usersCollection.Find(u => u.Id == id).FirstOrDefaultAsync();
            return MapToDto(user);
        }

        public async Task<User?> GetUserByUsernameAsync(string username)
        {
            return await _usersCollection.Find(u => u.Username == username).FirstOrDefaultAsync();
        }

        public async Task<List<UserDto>> GetAllUsersAsync(string? username)
        {
            if (string.IsNullOrWhiteSpace(username))
            {
                List<User> all_users = await _usersCollection.Find(_ => true).ToListAsync();
                List<UserDto> all_users_dto = new List<UserDto>();

                foreach (User user in all_users)
                {
                    var user_dto = MapToDto(user);
                    all_users_dto.Add(user_dto);
                }

                return all_users_dto;
            }

            var pattern = "^" + username;
            var filter = Builders<User>.Filter.Regex(u => u.Username,
                new MongoDB.Bson.BsonRegularExpression(pattern, "i"));

            List<User> users = await _usersCollection.Find(filter).ToListAsync();
            List<UserDto> users_dto = new List<UserDto>();

            foreach (User user in users)
            {
                var user_dto = MapToDto(user);
                users_dto.Add(user_dto);
            }

            return users_dto;
        }

        public async Task<UserDto?> UpdateUserAsync(string id, UpdateDefinition<User> update)
        {
            var filter = Builders<User>.Filter.Eq(u => u.Id, id);

            var options = new FindOneAndUpdateOptions<User>
            {
                ReturnDocument = ReturnDocument.After
            };

            var user = await _usersCollection.FindOneAndUpdateAsync(filter, update, options);
            return MapToDto(user);
        }

        public async Task FollowAsync(string userId, string followingUserId)
        {
            var filter = Builders<User>.Filter.Eq(u => u.Id, userId);
            var update = Builders<User>.Update.AddToSet(u => u.Following, followingUserId);
            var result = await _usersCollection.UpdateOneAsync(filter, update);
            if (result.MatchedCount == 0)
                throw new Exception("User not found.");
        }

        public async Task UnFollowAsync(string userId, string followingUserId)
        {
            var filter = Builders<User>.Filter.Eq(u => u.Id, userId);
            var update = Builders<User>.Update.Pull(u => u.Following, followingUserId);
            var result = await _usersCollection.UpdateOneAsync(filter, update);
            if (result.MatchedCount == 0)
                throw new Exception("User not found.");
        }

        public async Task DeleteUserAsync(string id)
        {
            await _routesCollection.DeleteManyAsync(r => r.UserId == id);
            await _usersCollection.DeleteOneAsync(u => u.Id == id);

            var updateFilter = Builders<User>.Filter.AnyEq("following", id);
            var updateDefinition = Builders<User>.Update.Pull("following", id);

            await _usersCollection.UpdateManyAsync(updateFilter, updateDefinition);
        }

        public async Task<List<UserDto>> GetFollowingUsersAsync(string userId)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();

            if (user == null || user.Following == null || !user.Following.Any())
            {
                return new List<UserDto>();
            }

            var followingUsers = await _usersCollection
                .Find(u => user.Following.Contains(u.Id!))
                .ToListAsync();

            return followingUsers.Select(u => MapToDto(u)).ToList();
        }

        public string GenerateToken(UserDto user)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            var jwtKey = Environment.GetEnvironmentVariable("JWT_KEY");
            var key = Encoding.ASCII.GetBytes(jwtKey!);

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(new[]
                {
                    new Claim(ClaimTypes.NameIdentifier, user.Id!.ToString()),
                    new Claim(ClaimTypes.Email, user.Email),
                }),
                Expires = DateTime.UtcNow.AddDays(7),
                SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(key),
                    SecurityAlgorithms.HmacSha256Signature)
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }

        public UserDto MapToDto(User user)
        {
            return new UserDto
            {
                Id = user.Id,
                Username = user.Username,
                Email = user.Email,
                Description = user.Description,
                TotalDistance = user.TotalDistance,
                TotalPositiveElevation = user.TotalPositiveElevation,
                TotalNegativeElevation = user.TotalNegativeElevation,
                MaxSpeed = user.MaxSpeed
            };
        }
    }
}
