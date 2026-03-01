using InfluxDB.Client;
using InfluxDB.Client.Api.Domain;
using InfluxDB.Client.Writes;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace RouteTracker.Services
{
    public class InfluxService
    {
        private readonly InfluxDBClient _client;
        private readonly string _org;
        private readonly string _bucket;

        public InfluxService()
        {
            var url = Environment.GetEnvironmentVariable("INFLUX_URL");
            var token = Environment.GetEnvironmentVariable("INFLUX_TOKEN");
            _org = Environment.GetEnvironmentVariable("INFLUX_ORG")!;
            _bucket = Environment.GetEnvironmentVariable("INFLUX_BUCKET")!;
            _client = new InfluxDBClient(url, token);
        }

        public async Task WriteRouteDataAsync(Models.RouteData data)
        {
            var point = PointData
                .Measurement("ruta")
                .Tag("id", data.Id)
                .Field("lat", data.Lat)
                .Field("lon", data.Lon)
                .Field("distance_diff", data.DistanceDiff)
                .Field("speed", data.Speed)
                .Field("heart_rate", data.HeartRate)
                .Field("elev_diff", data.ElevDiff)
                .Timestamp(DateTime.UtcNow, WritePrecision.Ns);

            await _client.GetWriteApiAsync().WritePointAsync(point, _bucket, _org);
        }

        public async Task<List<Dictionary<string, object>>> GetRoutePointsAsync(string influxId)
        {
            var results = new List<Dictionary<string, object>>();

            string query = $@"
                from(bucket: ""{_bucket}"")
                  |> range(start: -30d)
                  |> filter(fn: (r) => r[""_measurement""] == ""ruta"")
                  |> filter(fn: (r) => r[""id""] == ""{influxId}"")
                  |> pivot(rowKey:[""_time""], columnKey: [""_field""], valueColumn: ""_value"")
                  |> sort(columns: [""_time""], desc: false)";

            var queryApi = _client.GetQueryApi();

            var tables = await queryApi.QueryAsync(query, _org);

            foreach (var table in tables)
            {
                foreach (var record in table.Records)
                {
                    results.Add(record.Values);
                }
            }

            return results;
        }

        public async Task<Dictionary<string, double>> GetRouteAveragesAsync(string influxId)
        {
            var averages = new Dictionary<string, double>
            {
                { "average_speed", 0.0 },
                { "average_heart_rate", 0.0 }
            };

            string query = $@"
                from(bucket: ""{_bucket}"")
                  |> range(start: -30d)
                  |> filter(fn: (r) => r[""_measurement""] == ""ruta"")
                  |> filter(fn: (r) => r[""id""] == ""{influxId}"")
                  |> filter(fn: (r) => r[""_field""] == ""speed"" or r[""_field""] == ""heart_rate"")
                  |> mean()";

            var queryApi = _client.GetQueryApi();
            var tables = await queryApi.QueryAsync(query, _org);

            foreach (var table in tables)
            {
                foreach (var record in table.Records)
                {
                    var field = record.GetField();
                    var value = record.GetValue();

                    if (field == "speed") averages["average_speed"] = Convert.ToDouble(value);
                    if (field == "heart_rate") averages["average_heart_rate"] = Convert.ToDouble(value);
                }
            }

            return averages;
        }

        public async Task DeleteRoutePointsAsync(string influxId)
        {
            DateTime start = DateTime.UtcNow.AddYears(-10);
            DateTime stop = DateTime.UtcNow;

            string predicate = $"id = \"{influxId}\"";

            var deleteApi = _client.GetDeleteApi();

            try
            {
                await deleteApi.Delete(
                    start,
                    stop,
                    predicate,
                    _bucket,
                    _org
                );
            }
            catch (Exception ex)
            {
                throw new Exception(ex.Message);
            }
        }
    }
}