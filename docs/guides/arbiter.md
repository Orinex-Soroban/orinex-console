# Arbiter guide

You decide who gets the money when the payer and the payee disagree. First [connect your wallet](README.md#before-you-start) with the account named as arbiter in the deal.

## 1. Before a dispute

[Load the deal](README.md#find-a-deal) with its ID. While it is Created or Funded, you have no actions. You cannot open a dispute yourself: only the payer or the payee can, and only while the deal is Funded.

## 2. Decide

When the status is **Disputed**, the console shows "You are the arbiter" and two actions:

| Decision | Select | Result |
| :--- | :--- | :--- |
| The payee should be paid | **Release to payee** | The payee receives the amount minus the protocol fee. |
| The payer should get the money back | **Refund to payer** | The payer receives the full amount. |

Your decision covers the whole amount; it cannot be split. It is final, and neither you nor the contract's admin can change it.

The console does not store messages or evidence. Talk to both sides elsewhere and check the deal ID before you sign.

A dispute has no time limit in the contract. The money stays there until you decide, and the payer cannot reclaim it after the deadline. If you cannot act, tell both sides early.

## 3. Share the result

Send the transaction hash to both sides. They can [check it on Stellar Expert](README.md#what-happens-when-you-confirm).
