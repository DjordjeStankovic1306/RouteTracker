using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;
using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using System.Text.Json.Serialization;

namespace RouteTracker.Models
{
    public class Route
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string? Id { get; set; }

        [BsonElement("user_id")]
        [BsonRepresentation(BsonType.ObjectId)]
        [ValidateNever]
        public string UserId { get; set; } = null!;

        [BsonElement("route_name")]
        [JsonPropertyName("route_name")]
        public string RouteName { get; set; } = null!;

        [BsonElement("start_location")]
        [JsonPropertyName("start_location")]
        public string? StartLocation { get; set; }

        [BsonElement("final_location")]
        [JsonPropertyName("final_location")]
        public string? FinalLocation { get; set; }

        [BsonElement("distance")]
        public double Distance { get; set; } = 0;

        [BsonElement("duration")]
        public double Duration { get; set; } = 0;

        [BsonElement("status")]
        public string Status { get; set; } = "created";

        [BsonElement("positive_elevation")]
        public double PositiveElevation { get; set; } = 0;

        [BsonElement("negative_elevation")]
        public double NegativeElevation { get; set; } = 0;

        [BsonElement("date_created")]
        public DateTime DateCreated { get; set; } = DateTime.UtcNow;

        [BsonElement("average_speed")]
        public double AverageSpeed { get; set; } = 0;

        [BsonElement("max_speed")]
        public double MaxSpeed { get; set; } = 0;

        [BsonElement("average_heart_rate")]
        public int? AverageHeartRate { get; set; } = 0;

        [BsonElement("weather_condition")]
        [JsonPropertyName("weather_condition")]
        public string? WeatherCondition { get; set; }

        [BsonElement("influx_id")]
        [ValidateNever]
        public string InfluxId { get; set; } = null!;
    }
}