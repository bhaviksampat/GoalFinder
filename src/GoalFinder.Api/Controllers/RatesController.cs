using GoalFinder.Application.DTOs;
using GoalFinder.Application.Interfaces;
using GoalFinder.Domain.Entities;
using GoalFinder.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace GoalFinder.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RatesController : ControllerBase
{
    private readonly IRateRepository _rateRepository;

    public RatesController(IRateRepository rateRepository)
    {
        _rateRepository = rateRepository;
    }

    [HttpGet]
    public async Task<ActionResult> GetRates(CancellationToken ct)
    {
        var instruments = await _rateRepository.GetAllInstrumentsAsync(ct);
        var rates = await _rateRepository.GetActiveRatesAsync(ct);
        var taxRules = await _rateRepository.GetActiveTaxRulesAsync(ct);
        var quarter = await _rateRepository.GetQuarterTagAsync(ct);
        var freshness = await _rateRepository.GetFreshnessInfoAsync(ct);

        var list = instruments.Select(inst =>
        {
            var rate = rates.TryGetValue(inst.Id, out var r) ? r : new EffectiveRate { RatePercent = 6.0m };
            var rule = taxRules.TryGetValue(inst.Id, out var tr) ? tr : new TaxRule { TreatmentType = TaxTreatmentType.SlabRate };

            return new RateItemDto
            {
                InstrumentId = inst.Id,
                Name = inst.Name,
                Category = inst.Category.ToString(),
                RatePercent = rate.RatePercent,
                Compounding = rate.Compounding.ToString(),
                Source = rate.Source,
                QuarterTag = rate.QuarterTag,
                LockInMonths = inst.LockInMonths,
                Is80CEligible = inst.IsSection80CEligible,
                RiskTier = inst.RiskTier.ToString(),
                TaxTreatment = rule.TreatmentType.ToString()
            };
        }).ToList();

        return Ok(new
        {
            QuarterTag = quarter,
            FreshnessInfo = freshness,
            Rates = list
        });
    }

    [HttpPut]
    public async Task<ActionResult> UpdateRate(
        [FromBody] UpdateRateRequestDto request,
        CancellationToken ct)
    {
        await _rateRepository.UpdateRateAsync(request.InstrumentId, request.NewRatePercent, ct);
        return Ok(new { success = true, instrumentId = request.InstrumentId.ToString(), newRate = request.NewRatePercent });
    }

    [HttpPost("save")]
    public async Task<ActionResult> SaveConfiguration(
        [FromBody] SaveRatesConfigurationRequestDto request,
        CancellationToken ct)
    {
        await _rateRepository.SaveConfigurationAsync(request.QuarterTag, request.FreshnessInfo, request.Rates, ct);
        return Ok(new { success = true, message = "Rate configuration saved successfully." });
    }

    [HttpPost("reset")]
    public async Task<ActionResult> ResetToDefaults(CancellationToken ct)
    {
        await _rateRepository.ResetToDefaultsAsync(ct);
        return Ok(new { success = true, message = "Reset to official seed rates successfully." });
    }
}
