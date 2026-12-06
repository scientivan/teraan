// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

interface IUniswapV3PoolSlot0 {
    function slot0() external view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool);
    function token0() external view returns (address);
}

/// @notice Morpho Blue oracle for a WETH-collateral, USDC-loan market on Unichain Sepolia.
/// Returns the price of 1 wei of WETH in USDC base units, scaled by 1e36, as Morpho's IOracle
/// expects. It reads the Uniswap v3 pool's CURRENT price (slot0). A spot price can be moved
/// within one block, so this oracle is for testnet demos only and must never secure real funds.
contract UniswapSpotOracle {
    IUniswapV3PoolSlot0 public immutable pool;
    bool public immutable usdcIsToken0;

    constructor(address pool_, address usdc) {
        pool = IUniswapV3PoolSlot0(pool_);
        usdcIsToken0 = IUniswapV3PoolSlot0(pool_).token0() == usdc;
    }

    function price() external view returns (uint256) {
        (uint160 sqrtPriceX96,,,,,,) = pool.slot0();
        uint256 sq = uint256(sqrtPriceX96) * uint256(sqrtPriceX96); // token1 per token0, Q192
        if (usdcIsToken0) {
            // token1 = WETH per USDC. Price of WETH in USDC = 1 / that.
            return (1e36 << 96) / (sq >> 96);
        }
        // token1 = USDC per WETH.
        return ((sq >> 96) * 1e36) >> 96;
    }
}
