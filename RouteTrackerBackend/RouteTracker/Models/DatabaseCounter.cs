using MongoDB.Bson.Serialization.Attributes;

namespace RouteTracker.Models
{
    public class DatabaseCounter
    {
            [BsonId]
            public string Id { get; set; } = null!;

            [BsonElement("sequence_value")]
            public long SequenceValue { get; set; }
    }
}
