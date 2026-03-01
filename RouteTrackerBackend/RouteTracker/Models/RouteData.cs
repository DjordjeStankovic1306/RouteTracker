namespace RouteTracker.Models
{
    public class RouteData
    {
        public string Id { get; set; } = string.Empty;
        public double Lat { get; set; }
        public double Lon { get; set; }
        public double DistanceDiff { get; set; }
        public double Speed { get; set; }
        public int HeartRate { get; set; }
        public double ElevDiff { get; set; }
        public long? Timestamp { get; set; }
    }
}
