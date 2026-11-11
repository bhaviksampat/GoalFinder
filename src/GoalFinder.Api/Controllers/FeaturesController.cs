using GoalFinder.Application.DTOs;
using Microsoft.AspNetCore.Mvc;

namespace GoalFinder.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FeaturesController : ControllerBase
{
    private readonly IConfiguration _configuration;

    public FeaturesController(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    [HttpGet]
    public ActionResult<FeatureFlagsDto> GetFeatures()
    {
        bool enabled = _configuration.GetValue<bool>("Features:EnablePortfolioTracker", true);
        return Ok(new FeatureFlagsDto
        {
            EnablePortfolioTracker = enabled
        });
    }
}
