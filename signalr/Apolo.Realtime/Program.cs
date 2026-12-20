using Apolo.Realtime.Hubs;
using Apolo.Realtime.Services;

var builder = WebApplication.CreateBuilder(args);

var allowedOrigins = (Environment.GetEnvironmentVariable("SIGNALR_ALLOWED_ORIGINS")
    ?? "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("ApoloFrontend", policy =>
    {
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});
builder.Services.AddHttpClient<SupabaseTokenValidator>();
builder.Services.AddSignalR(options =>
{
    options.EnableDetailedErrors = builder.Environment.IsDevelopment();
});

var app = builder.Build();

app.UseCors("ApoloFrontend");
app.MapGet("/health", () => Results.Ok(new
{
    status = "ok",
    service = "Apolo SignalR"
}));
app.MapHub<AppointmentHub>("/hubs/appointments");

app.Run();
