using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using MongoDB.Bson;
using MongoDB.Driver;
using RouteTracker.Models;
using RouteTracker.Services;
using System.Security.Claims;
using System.Text.Json;
using Route = RouteTracker.Models.Route;

namespace RouteTracker.Controllers
{
    [ApiController]
    [Route("api/users")]
    public class UserController : ControllerBase
    {
        private readonly UserService _userService;
        private readonly RouteService _routeService;

        public UserController(UserService userService, RouteService routeService)
        {
            _userService = userService;
            _routeService = routeService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register(User user)
        {
            try
            {
                await _userService.RegisterAsync(user);
                return Ok();
            }
            catch (Exception ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest login)
        {
            try
            {
                string? token = null;
                var user = await _userService.LoginAsync(login.Email, login.Password);

                if (user != null)
                    token = _userService.GenerateToken(user);

                return token == null ? BadRequest("Invalid email or password.") : Ok(new { token = token, user = user });
            }
            catch (Exception ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpGet]
        [Authorize]
        public async Task<ActionResult<List<UserDto>>> GetAllUsers([FromQuery] string? username)
        {
            try
            {
                return Ok(await _userService.GetAllUsersAsync(username));
            }
            catch (Exception ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("{id}")]
        [Authorize]
        public async Task<ActionResult<UserDto>> GetUser(string id)
        {
            try
            {
                var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

                if (currentUserId == null)
                {
                    return Unauthorized();
                }

                return Ok(await _userService.GetUserByIdAsync(id));
            }
            catch (Exception ex)
            {

                return BadRequest(ex.Message);
            }
        }

        [HttpGet("following")]
        [Authorize]
        public async Task<ActionResult<List<UserDto>>> GetFollowingUsers()
        {
            try
            {
                var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

                if (currentUserId == null)
                {
                    return Unauthorized();
                }

                return Ok(await _userService.GetFollowingUsersAsync(currentUserId));
            }
            catch (Exception ex)
            {

                return BadRequest(ex.Message);
            }
        }

        [HttpGet("routes/{id}")]
        [Authorize]
        public async Task<ActionResult<List<Route>>> GetRoutes(string id)
        {
            try
            {
                var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

                if (currentUserId == null)
                {
                    return Unauthorized();
                }

                return Ok(await _routeService.GetUserRoutesAsync(id));
            }
            catch (Exception ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [HttpPatch]
        [Authorize]
        public async Task<IActionResult> UpdateUser([FromBody] JsonElement updatesJson)
        {
            try
            {
                var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

                if (currentUserId == null)
                {
                    return Unauthorized();
                }

                if (updatesJson.ValueKind == JsonValueKind.Undefined || updatesJson.ValueKind == JsonValueKind.Null)
                    return BadRequest("There is no data to update.");

                var bsonDoc = BsonDocument.Parse(updatesJson.GetRawText());

                if(bsonDoc.Contains("username"))
                {
                    var newUsername = bsonDoc["username"].AsString;
                    var existingUser = await _userService.GetUserByUsernameAsync(newUsername);

                    if (existingUser != null && existingUser.Id != currentUserId)
                    {
                        return BadRequest("Username is already taken.");
                    }
                }

                var forbiddenFields = new List<string> {
                    "_id",
                    "total_distance",
                    "total_positive_elevation",
                    "total_negative_elevation",
                    "max_speed",
                    "following"
                };

                var updateDefs = new List<UpdateDefinition<User>>();

                foreach (var element in bsonDoc)
                {
                    var fieldName = element.Name.ToLower();
                    if (forbiddenFields.Contains(fieldName)) continue;
                    if (fieldName == "password")
                    {
                        var plainPassword = element.Value.AsString;
                        if (!string.IsNullOrEmpty(plainPassword))
                        {
                            var hashedPassword = BCrypt.Net.BCrypt.HashPassword(plainPassword);
                            updateDefs.Add(Builders<User>.Update.Set("password", hashedPassword));
                        }
                        continue;
                    }

                    updateDefs.Add(Builders<User>.Update.Set(element.Name, element.Value));
                }

                if (!updateDefs.Any())
                    return BadRequest("None of the submitted fields are allowed to be changed.");

                var combinedUpdate = Builders<User>.Update.Combine(updateDefs);
                var result = await _userService.UpdateUserAsync(currentUserId, combinedUpdate);

                if (result == null) return NotFound("User not found.");

                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(ex.Message);
            }
        }

        [Authorize]
        [HttpPatch("follow/{id}")]
        public async Task<IActionResult> Follow(string id)
        {
            try
            {
                var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

                if (currentUserId == null)
                {
                    return Unauthorized();
                }

                await _userService.FollowAsync(currentUserId, id);
                return Ok(new { message = "User is followed." });
            }
            catch (Exception ex)
            {
                return NotFound(ex.Message);
            }
        }

        [Authorize]
        [HttpPatch("unfollow/{id}")]
        public async Task<IActionResult> UnFollow(string id)
        {
            try
            {
                var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

                if (currentUserId == null)
                {
                    return Unauthorized();
                }

                await _userService.UnFollowAsync(currentUserId, id);
                return Ok(new { message = "User is unfollowed." });
            }
            catch (Exception ex)
            {
                return NotFound(ex.Message);
            }
        }

        [Authorize]
        [HttpDelete]
        public async Task<IActionResult> Delete()
        {
            try
            {
                var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

                if (currentUserId == null)
                {
                    return Unauthorized();
                }

                await _userService.DeleteUserAsync(currentUserId);

                return Ok();
            }
            catch (Exception ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}
