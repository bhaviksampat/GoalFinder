using GoalFinder.Application.DTOs;
using GoalFinder.Application.Interfaces;
using GoalFinder.Domain.Models;
using Microsoft.AspNetCore.Mvc;

namespace GoalFinder.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RecommendationsController : ControllerBase
{
    private readonly IRecommendationService _recommendationService;

    public RecommendationsController(IRecommendationService recommendationService)
    {
        _recommendationService = recommendationService;
    }

    [HttpPost]
    public async Task<ActionResult<RecommendationResult>> GetRecommendations(
        [FromBody] RecommendationRequestDto request,
        CancellationToken ct)
    {
        var context = new GoalContext
        {
            GoalType = request.GoalType,
            TargetAmount = request.TargetAmount,
            AdjustForInflation = request.AdjustForInflation,
            InflationRatePercent = request.InflationRatePercent,
            HorizonMonths = request.HorizonMonths,
            TargetDate = request.TargetDate,
            RiskMode = request.RiskMode,
            TaxRegime = request.TaxRegime,
            UserTaxSlabPercent = request.UserTaxSlabPercent,
            DesiredEquityPercent = request.DesiredEquityPercent,
            CurrentSavings = request.CurrentSavings,
            InvestmentType = string.IsNullOrWhiteSpace(request.InvestmentType) ? "Sip" : request.InvestmentType,
            LumpSumAmount = request.LumpSumAmount > 0 ? request.LumpSumAmount : request.CurrentSavings,
            HasDaughterUnder10 = request.HasDaughterUnder10,
            ChildCurrentAge = request.ChildCurrentAge,
            IsSeniorCitizen = request.IsSeniorCitizen,
            IsSalaried = request.IsSalaried,
            HasNoSpecificGoal = request.HasNoSpecificGoal,
            HasEmergencyReserve = request.HasEmergencyReserve,
            MonthlySurplusAmount = request.MonthlySurplusAmount,
            SelectedInstrumentIds = request.SelectedInstrumentIds
        };


        var result = await _recommendationService.GetRecommendationsAsync(context, ct);
        return Ok(result);
    }

    [HttpPost("scenarios")]
    public async Task<ActionResult<ScenarioComparisonResponseDto>> GetScenarios(
        [FromBody] ScenarioRequestDto request,
        CancellationToken ct)
    {
        var result = await _recommendationService.GetHorizonScenariosAsync(request, ct);
        return Ok(result);
    }
}

