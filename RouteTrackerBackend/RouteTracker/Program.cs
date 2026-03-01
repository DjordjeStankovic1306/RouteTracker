using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;
using RouteTracker.Services;
using System.Text;
using DotNetEnv;

var builder = WebApplication.CreateBuilder(args);

DotNetEnv.Env.Load();

var jwtKey = Environment.GetEnvironmentVariable("JWT_KEY");
var key = Encoding.ASCII.GetBytes(jwtKey!);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(key),
        ValidateIssuer = false,
        ValidateAudience = false,
        ClockSkew = TimeSpan.Zero
    };
});

builder.Services.AddCors(options => {
    options.AddPolicy("AllowReactApp",
        policy => policy.WithOrigins("http://localhost:4000")
                        .AllowAnyMethod()
                        .AllowAnyHeader());
});

builder.Services.AddSingleton<IMongoClient>(sp => {
    var connectionString = Environment.GetEnvironmentVariable("MONGODB_CONNECTION");
    return new MongoClient(connectionString);
});

builder.Services.AddScoped(sp => {
    var client = sp.GetRequiredService<IMongoClient>();
    var dbName = Environment.GetEnvironmentVariable("MONGODB_DATABASE");
    return client.GetDatabase(dbName);
});

builder.Services.AddScoped<InfluxService>();
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<RouteService>();

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("AllowReactApp");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();