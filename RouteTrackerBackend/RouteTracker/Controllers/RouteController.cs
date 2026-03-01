using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using MongoDB.Bson;
using MongoDB.Driver;
using RouteTracker.Models;
using RouteTracker.Services;
using System.Linq;
using System.Security.Claims;
using System.Text.Json;
using ZstdSharp.Unsafe;
using Route = RouteTracker.Models.Route;
using RouteData = RouteTracker.Models.RouteData;

[Authorize]
[ApiController]
[Microsoft.AspNetCore.Mvc.Route("api/routes")]
public class RoutesController : ControllerBase
{
    private readonly RouteService _routeService;
    private readonly InfluxService _influxService;

    public RoutesController(RouteService routeService, InfluxService influxService)
    {
        _routeService = routeService;
        _influxService = influxService;
    }

    [HttpPost]
    [Authorize]
    public async Task<IActionResult> CreateRoute([FromBody] Route route)
    {
        try
        {
            var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (currentUserId == null)
            {
                return Unauthorized();
            }

            route.UserId = currentUserId;

            var influx_id = await _routeService.GetNextSequenceValueAsync("influx_id");
            route.InfluxId = influx_id.ToString();

            var createdRoute = await _routeService.CreateRoute(route);
            return Ok(createdRoute);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPatch("{id}")]
    [Authorize]
    public async Task<IActionResult> UpdateRoute(string id, [FromBody] JsonElement updatesJson)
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

            var allowedFields = new Dictionary<string, string> {
                { "route_name", "RouteName" },
                { "start_location", "StartLocation" },
                { "final_location", "FinalLocation" },
                { "weather_condition", "WeatherCondition" },
                {"status", "Status" }
            };

            var updateDefs = new List<UpdateDefinition<Route>>();

            foreach (var element in bsonDoc)
            {
                var fieldName = element.Name.ToLower();
                if (!allowedFields.ContainsKey(fieldName)) continue;
                var targetProperty = allowedFields[fieldName];
                updateDefs.Add(Builders<Route>.Update.Set(targetProperty, element.Value));
            }

            if (!updateDefs.Any())
                return BadRequest("None of the submitted fields are allowed to be changed.");

            var combinedUpdate = Builders<Route>.Update.Combine(updateDefs);
            var updatedRoute = await _routeService.UpdateRouteAsync(id, combinedUpdate);

            if (updatedRoute == null)
                return NotFound("Route not found");

            if (updatedRoute.UserId != currentUserId)
                return Forbid("You do not have permission to modify this route.");

            return Ok(updatedRoute);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("{id}")]
    [Authorize]
    public async Task<ActionResult<Route>> GetRoute(string id)
    {
        try
        {
            var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (currentUserId == null)
            {
                return Unauthorized();
            }

            return Ok(await _routeService.GetRouteByIdAsync(id));
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPost("data/{id}")]
    [Authorize]
    public async Task<IActionResult> WriteRouteData(string id, [FromBody] RouteData routeData)
    {
        try
        {
            var routeId = id;
            var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (currentUserId == null)
            {
                return Unauthorized();
            }

            var influxId = await _routeService.GetInfluxIdAsync(routeId);
            routeData.Id = influxId!.ToString();

            await _influxService.WriteRouteDataAsync(routeData);

            var averages = await _influxService.GetRouteAveragesAsync(influxId);

            await _routeService.UpdateRouteAndUserStats(routeId, currentUserId, routeData.DistanceDiff, routeData.ElevDiff, routeData.Speed, averages["average_speed"], (int)averages["average_heart_rate"]);

            return Ok();
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("data/{id}")]
    [Authorize]
    public async Task<IActionResult> GetRouteData(string id)
    {
        try
        {
            var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (currentUserId == null)
            {
                return Unauthorized();
            }

            var influxId = await _routeService.GetInfluxIdAsync(id);

            var results = await _influxService.GetRoutePointsAsync(influxId!);

            return Ok(results);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpDelete("{id}")]
    [Authorize]
    public async Task<IActionResult> DeleteRoute(string id)
    {
        try
        {
            var currentUserId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (currentUserId == null)
            {
                return Unauthorized();
            }

            var influxID = await _routeService.GetInfluxIdAsync(id);
            await _routeService.DeleteRouteAsync(id);
            await _influxService.DeleteRoutePointsAsync(influxID!);
            await _routeService.RecalculateUserStatsAsync(currentUserId);

            return Ok();
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }
}