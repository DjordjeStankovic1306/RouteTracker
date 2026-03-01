using MongoDB.Driver;
using RouteTracker.Models;
using Route = RouteTracker.Models.Route;

namespace RouteTracker.Services
{
    public class RouteService
    {
        private readonly IMongoCollection<Route> _routesCollection;
        private readonly IMongoCollection<User> _usersCollection;
        private readonly IMongoCollection<DatabaseCounter> _countersCollection;

        public RouteService(IMongoDatabase database)
        {
            _routesCollection = database.GetCollection<Route>("routes");
            _usersCollection = database.GetCollection<User>("users");
            _countersCollection = database.GetCollection<DatabaseCounter>("counters");
        }

        public async Task<Route> CreateRoute(Route route)
        {
            await _routesCollection.InsertOneAsync(route);
            return route;
        }

        public async Task<Route?> GetRouteByIdAsync(string id)
        {
            return await _routesCollection.Find(r => r.Id == id).FirstOrDefaultAsync();
        }

        public async Task<long> GetNextSequenceValueAsync(string sequenceName)
        {
            var filter = Builders<DatabaseCounter>.Filter.Eq(c => c.Id, sequenceName);
            var update = Builders<DatabaseCounter>.Update.Inc(c => c.SequenceValue, 1);
            var options = new FindOneAndUpdateOptions<DatabaseCounter>
            {
                ReturnDocument = ReturnDocument.After,
                IsUpsert = true
            };

            var counter = await _countersCollection.FindOneAndUpdateAsync(filter, update, options);
            return counter.SequenceValue;
        }

        public async Task<Route?> UpdateRouteAsync(string routeId, UpdateDefinition<Route> update)
        {
            var options = new FindOneAndUpdateOptions<Route>
            {
                ReturnDocument = ReturnDocument.After
            };

            return await _routesCollection.FindOneAndUpdateAsync(
                r => r.Id == routeId,
                update,
                options
            );
        }

        public async Task DeleteRouteAsync(string id)
        {
            await _routesCollection.DeleteOneAsync(r => r.Id == id);

        }

        public async Task<string?> GetInfluxIdAsync(string routeId)
        {
            var projection = Builders<Route>.Projection.Include(r => r.InfluxId).Exclude(r => r.Id);

            var route = await _routesCollection
                .Find(r => r.Id == routeId)
                .Project<Route>(projection)
                .FirstOrDefaultAsync();

            return route?.InfluxId;
        }

        public async Task<List<Route>> GetUserRoutesAsync(string userId)
        {
            return await _routesCollection.Find(r => r.UserId == userId)
                                .SortByDescending(r => r.DateCreated)
                                .ToListAsync();
        }

        public async Task UpdateRouteAndUserStats(string routeId, string userId, double distance, double elevDiff, double speed, double averageSpeed, int averageHeartRate)
        {
            var routeUpdate = Builders<Route>.Update
                .Inc(r => r.Distance, distance)
                .Inc(r => r.Duration, 5)
                .Inc(r => r.PositiveElevation, elevDiff > 0 ? elevDiff : 0)
                .Inc(r => r.NegativeElevation, elevDiff < 0 ? Math.Abs(elevDiff) : 0)
                .Max(r => r.MaxSpeed, speed)
                .Set(r => r.AverageSpeed, averageSpeed)
                .Set(r => r.AverageHeartRate, averageHeartRate);

            await _routesCollection.UpdateOneAsync(r => r.Id == routeId, routeUpdate);

            var userUpdate = Builders<User>.Update
                .Inc(u => u.TotalDistance, distance)
                .Inc(u => u.TotalPositiveElevation, elevDiff > 0 ? elevDiff : 0)
                .Inc(u => u.TotalNegativeElevation, elevDiff < 0 ? Math.Abs(elevDiff) : 0)
                .Max(u => u.MaxSpeed, speed);

            await _usersCollection.UpdateOneAsync(u => u.Id == userId, userUpdate);
        }

        public async Task RecalculateUserStatsAsync(string userId)
        {
            var stats = await _routesCollection.Aggregate()
                .Match(r => r.UserId == userId)
                .Group(r => r.UserId, g => new
                {
                    TotalDistance = g.Sum(r => r.Distance),
                    TotalPositive = g.Sum(r => r.PositiveElevation),
                    TotalNegative = g.Sum(r => r.NegativeElevation),
                    MaxSpeed = g.Max(r => r.MaxSpeed)
                })
                .FirstOrDefaultAsync();

            var update = Builders<User>.Update
                .Set(u => u.TotalDistance, stats?.TotalDistance ?? 0)
                .Set(u => u.TotalPositiveElevation, stats?.TotalPositive ?? 0)
                .Set(u => u.TotalNegativeElevation, stats?.TotalNegative ?? 0)
                .Set(u => u.MaxSpeed, stats?.MaxSpeed ?? 0);

            await _usersCollection.UpdateOneAsync(u => u.Id == userId, update);
        }
    }
}