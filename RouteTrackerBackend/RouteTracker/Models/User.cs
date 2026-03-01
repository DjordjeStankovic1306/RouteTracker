using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using System.Text.Json.Serialization;

namespace RouteTracker.Models
{
    public class User
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string? Id { get; set; }

        [BsonElement("username")]
        public string Username { get; set; } = null!;

        [BsonElement("password")]
        public string Password { get; set; } = null!;

        [BsonElement("email")]
        public string Email { get; set; } = null!;

        [BsonElement("description")]
        public string? Description { get; set; }

        [BsonElement("total_distance")]
        public double TotalDistance { get; set; } = 0;

        [BsonElement("total_positive_elevation")]
        public double TotalPositiveElevation { get; set; } = 0;

        [BsonElement("total_negative_elevation")]
        public double TotalNegativeElevation { get; set; } = 0;

        [BsonElement("max_speed")]
        public double MaxSpeed { get; set; } = 0;

        [BsonElement("following")]
        public List<string> Following { get; set; } = new();
    }
}
