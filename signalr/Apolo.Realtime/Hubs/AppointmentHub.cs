using Apolo.Realtime.Services;
using Microsoft.AspNetCore.SignalR;

namespace Apolo.Realtime.Hubs;

public sealed record AppointmentNotification(
    string AppointmentId,
    string Action,
    string Status,
    string PetName,
    DateTimeOffset OccurredAt
);

public sealed class AppointmentHub(SupabaseTokenValidator tokenValidator) : Hub
{
    public override async Task OnConnectedAsync()
    {
        var httpContext = Context.GetHttpContext();
        var token = httpContext?.Request.Query["access_token"].FirstOrDefault();

        if (string.IsNullOrWhiteSpace(token))
        {
            var authorization = httpContext?.Request.Headers.Authorization.ToString();
            if (authorization?.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase) == true)
            {
                token = authorization["Bearer ".Length..].Trim();
            }
        }

        if (string.IsNullOrWhiteSpace(token)
            || !await tokenValidator.IsValidAsync(token, Context.ConnectionAborted))
        {
            Context.Abort();
            return;
        }

        await base.OnConnectedAsync();
    }

    public Task PublishAppointmentChange(AppointmentNotification notification)
    {
        if (string.IsNullOrWhiteSpace(notification.AppointmentId)
            || string.IsNullOrWhiteSpace(notification.Action))
        {
            throw new HubException("La notificación de cita no es válida.");
        }

        var safeNotification = notification with
        {
            PetName = notification.PetName?.Trim() ?? string.Empty,
            OccurredAt = DateTimeOffset.UtcNow
        };

        return Clients.Others.SendAsync("AppointmentChanged", safeNotification);
    }
}
