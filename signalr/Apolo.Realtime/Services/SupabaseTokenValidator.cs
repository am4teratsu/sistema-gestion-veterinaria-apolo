using System.Net.Http.Headers;

namespace Apolo.Realtime.Services;

public sealed class SupabaseTokenValidator(HttpClient httpClient)
{
    public async Task<bool> IsValidAsync(string token, CancellationToken cancellationToken)
    {
        var supabaseUrl = Environment.GetEnvironmentVariable("VITE_SUPABASE_URL")?.TrimEnd('/');
        var supabaseKey = Environment.GetEnvironmentVariable("VITE_SUPABASE_ANON_KEY");

        if (string.IsNullOrWhiteSpace(supabaseUrl)
            || string.IsNullOrWhiteSpace(supabaseKey)
            || string.IsNullOrWhiteSpace(token))
        {
            return false;
        }

        using var request = new HttpRequestMessage(HttpMethod.Get, $"{supabaseUrl}/auth/v1/user");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Headers.Add("apikey", supabaseKey);

        try
        {
            using var response = await httpClient.SendAsync(request, cancellationToken);
            return response.IsSuccessStatusCode;
        }
        catch (HttpRequestException)
        {
            return false;
        }
    }
}
