using GoalFinder.Application.Interfaces;
using GoalFinder.Domain.Models;
using Microsoft.AspNetCore.Mvc;

namespace GoalFinder.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GoalsController : ControllerBase
{
    private readonly IRecommendationService _recommendationService;

    public GoalsController(IRecommendationService recommendationService)
    {
        _recommendationService = recommendationService;
    }

    [HttpGet("presets")]
    public async Task<ActionResult<IReadOnlyList<GoalPreset>>> GetPresets(CancellationToken ct)
    {
        var presets = await _recommendationService.GetPresetsAsync(ct);
        return Ok(presets);
    }
}
