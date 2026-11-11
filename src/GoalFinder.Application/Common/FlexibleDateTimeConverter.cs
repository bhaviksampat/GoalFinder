using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace GoalFinder.Application.Common;

/// <summary>
/// Custom JsonConverter for Nullable DateTime that flexibly handles:
/// - "yyyy-MM" (e.g. "2028-06" produced by HTML input type="month")
/// - "yyyy-MM-dd"
/// - Standard ISO 8601 strings (with or without time / timezone)
/// - Empty string or whitespace (deserialized as null instead of throwing)
/// </summary>
public class FlexibleNullableDateTimeConverter : JsonConverter<DateTime?>
{
    private static readonly string[] ExactFormats =
    {
        "yyyy-MM",
        "yyyy/MM",
        "yyyy-MM-dd",
        "yyyy/MM/dd",
        "yyyy-MM-ddTHH:mm:ss",
        "yyyy-MM-ddTHH:mm:ssZ",
        "yyyy-MM-ddTHH:mm:ss.fffZ",
        "yyyy-MM-ddTHH:mm:ss.fffffffZ",
        "yyyy-MM-ddTHH:mm:ssK"
    };

    public override DateTime? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType == JsonTokenType.Null)
        {
            return null;
        }

        if (reader.TokenType == JsonTokenType.String)
        {
            string? value = reader.GetString();
            if (string.IsNullOrWhiteSpace(value))
            {
                return null;
            }

            value = value.Trim();

            // 1. Check for "yyyy-MM" format specifically: treat as 1st day of month in UTC
            if (value.Length == 7 && value[4] == '-' &&
                int.TryParse(value.AsSpan(0, 4), out int year) &&
                int.TryParse(value.AsSpan(5, 2), out int month) &&
                month >= 1 && month <= 12)
            {
                return new DateTime(year, month, 1, 0, 0, 0, DateTimeKind.Utc);
            }

            // 2. Try parsing exact formats
            if (DateTime.TryParseExact(value, ExactFormats, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var exactDt))
            {
                return exactDt.Kind == DateTimeKind.Unspecified
                    ? DateTime.SpecifyKind(exactDt, DateTimeKind.Utc)
                    : exactDt.ToUniversalTime();
            }

            // 3. Fallback to general DateTime parser
            if (DateTime.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind | DateTimeStyles.AssumeUniversal, out var generalDt))
            {
                return generalDt.Kind == DateTimeKind.Unspecified
                    ? DateTime.SpecifyKind(generalDt, DateTimeKind.Utc)
                    : generalDt.ToUniversalTime();
            }
        }

        return null;
    }

    public override void Write(Utf8JsonWriter writer, DateTime? value, JsonSerializerOptions options)
    {
        if (value.HasValue)
        {
            writer.WriteStringValue(value.Value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
        }
        else
        {
            writer.WriteNullValue();
        }
    }
}

/// <summary>
/// Custom JsonConverter for non-nullable DateTime that leverages FlexibleNullableDateTimeConverter.
/// </summary>
public class FlexibleDateTimeConverter : JsonConverter<DateTime>
{
    private static readonly FlexibleNullableDateTimeConverter NullableConverter = new();

    public override DateTime Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var result = NullableConverter.Read(ref reader, typeof(DateTime?), options);
        return result ?? default;
    }

    public override void Write(Utf8JsonWriter writer, DateTime value, JsonSerializerOptions options)
    {
        writer.WriteStringValue(value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
    }
}
