using GoalFinder.Application.DTOs;
using GoalFinder.Application.Interfaces;
using GoalFinder.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace GoalFinder.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class InvestmentsController : ControllerBase
{
    private readonly IInvestmentService _investmentService;

    public InvestmentsController(IInvestmentService investmentService)
    {
        _investmentService = investmentService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<InvestmentResponseDto>>> GetAll(
        [FromQuery] string? user,
        [FromQuery] GoalType? goal,
        [FromQuery] InvestmentStatus? status,
        CancellationToken ct)
    {
        var result = await _investmentService.GetAllAsync(user, goal, status, ct);
        return Ok(result);
    }

    [HttpGet("dashboard")]
    public async Task<ActionResult<InvestmentDashboardDto>> GetDashboard(CancellationToken ct)
    {
        var result = await _investmentService.GetDashboardAsync(ct);
        return Ok(result);
    }

    [HttpPost("break-advisor")]
    public async Task<ActionResult<BreakAdvisorResponseDto>> AnalyzeBreakOrder(
        [FromBody] BreakAdvisorRequestDto request,
        CancellationToken ct)
    {
        if (request.AmountNeeded <= 0)
        {
            return BadRequest(new { error = "AmountNeeded must be greater than zero." });
        }

        var result = await _investmentService.AnalyzeBreakOrderAsync(request, ct);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<InvestmentResponseDto>> GetById(Guid id, CancellationToken ct)
    {
        var result = await _investmentService.GetByIdAsync(id, ct);
        if (result == null) return NotFound(new { error = $"Investment with ID {id} not found." });
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<InvestmentResponseDto>> Create(
        [FromBody] CreateInvestmentDto dto,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(dto.UserName))
        {
            return BadRequest(new { error = "User Name is required." });
        }
        if (dto.InvestedAmount <= 0)
        {
            return BadRequest(new { error = "Invested amount must be greater than zero." });
        }

        var result = await _investmentService.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<InvestmentResponseDto>> Update(
        Guid id,
        [FromBody] UpdateInvestmentDto dto,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(dto.UserName))
        {
            return BadRequest(new { error = "User Name is required." });
        }
        if (dto.InvestedAmount <= 0)
        {
            return BadRequest(new { error = "Invested amount must be greater than zero." });
        }

        var result = await _investmentService.UpdateAsync(id, dto, ct);
        if (result == null) return NotFound(new { error = $"Investment with ID {id} not found." });
        return Ok(result);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        bool deleted = await _investmentService.DeleteAsync(id, ct);
        if (!deleted) return NotFound(new { error = $"Investment with ID {id} not found." });
        return NoContent();
    }
}
