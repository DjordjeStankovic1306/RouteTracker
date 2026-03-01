namespace RouteTracker.Models
{
    public class UserDto
    {
        public string? Id { get; set; }

        public string Username { get; set; } = null!;

        public string Email { get; set; } = null!;

        public string? Description { get; set; }

        public double TotalDistance { get; set; } = 0;

        public double TotalPositiveElevation { get; set; } = 0;

        public double TotalNegativeElevation { get; set; } = 0;

        public double MaxSpeed { get; set; } = 0;
    }
}
