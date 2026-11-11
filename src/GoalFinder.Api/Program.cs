using System.Text.Json.Serialization;
using GoalFinder.Application.Common;
using GoalFinder.Application.Interfaces;
using GoalFinder.Application.Services;
using GoalFinder.Domain.Services;
using GoalFinder.Infrastructure.Repositories;

var builder = WebApplication.CreateBuilder(args);

// Add controllers with JSON string enum conversion, flexible DateTime converter, and camelCase
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        options.JsonSerializerOptions.Converters.Add(new FlexibleNullableDateTimeConverter());
        options.JsonSerializerOptions.Converters.Add(new FlexibleDateTimeConverter());
        options.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
    });

// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

// Register CORS for Frontend (Vite on 5173 / any dev origin)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAllDev", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

// Domain services
builder.Services.AddSingleton<TaxCalculator>();
builder.Services.AddSingleton<SipCalculator>();
builder.Services.AddScoped<RecommendationEngine>();

// Infrastructure
builder.Services.AddSingleton<IRateRepository, JsonRateRepository>();
builder.Services.AddSingleton<IInvestmentRepository, JsonInvestmentRepository>();

// Application services
builder.Services.AddScoped<IRecommendationService, RecommendationService>();
builder.Services.AddScoped<IInvestmentService, InvestmentService>();


var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("AllowAllDev");

app.UseHttpsRedirection();

app.MapControllers();

app.Run();
