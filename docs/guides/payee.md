# Payee guide

You receive the money when the payer releases it. First [connect your wallet](README.md#before-you-start).

## 1. Check the deal before you start work

Ask the payer for the deal ID and [load the deal](README.md#find-a-deal). Check that:

- the payee is your address;
- you know and accept the arbiter;
- the amount is right. It is in base units: on the testnet deployment, `10000000` is 1 XLM;
- the deadline gives you enough time.

The status **Created** means that the money is not in the contract yet. Wait for **Funded**.

You will receive the amount minus the protocol fee shown under **Protocol parameters**. The fee is the one in force when the deal is released, not when it was created.

## 2. While the deal is funded

| You want to | Select | Result |
| :--- | :--- | :--- |
| Cancel the deal | **Refund to payer** | The full amount returns to the payer. This is final. |
| Get a decision from the arbiter | **Raise dispute** | The deal is frozen until the arbiter decides. |

You cannot release the money to yourself. Only the payer can, or the arbiter after a dispute.

**Watch the deadline.** After it, the payer can take the full amount back if the deal is still Funded. If you disagree about the work, raise the dispute before the deadline. While a deal is disputed, the payer cannot reclaim.

## 3. After the payment

The status becomes **Released**. Ask the payer or the arbiter for the transaction hash, or look up your account on Stellar Expert. The steps are in [What happens when you confirm](README.md#what-happens-when-you-confirm).
