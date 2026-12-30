# Payer guide

You create the deal, put the money in, and decide when the payee is paid. First [connect your wallet](README.md#before-you-start).

## 1. Create the deal

Open the **New agreement** tab and fill in:

| Field | What to enter |
| :--- | :--- |
| Payee address | The account that will be paid (`G…`) |
| Arbiter address | The account that decides a dispute (`G…`) |
| Amount (base units) | A whole number in the token's smallest unit |
| Deadline | A future date and time, in your local time zone |

The payer is your connected wallet. Payer, payee and arbiter must be three different accounts.

**About the amount:** the contract does not use decimals. The testnet deployment holds XLM, which has 7 decimal places, so 1 XLM is `10000000`.

**About the deadline:** it has two uses. You must fund the deal before it. If the deal is funded and still open after it, you can take the money back.

Select **Create deal** and sign. No deal money moves yet. The console loads the new deal, so note its ID and send it to the payee and the arbiter.

## 2. Fund the deal

Check the addresses, the amount and the deadline once more, because a deal cannot be edited. Then select **Fund deal** and sign. The full amount moves into the contract and the status becomes Funded.

After the deadline this button is disabled. You then need a new deal.

## 3. Finish the deal

| You want to | Select | Result |
| :--- | :--- | :--- |
| Pay the payee | **Release to payee** | The payee receives the amount minus the protocol fee. |
| Get a decision from the arbiter | **Raise dispute** | The deal is frozen. Only the arbiter can act. |
| Take the money back after the deadline | **Reclaim** | The full amount returns to you. |

A release is final. Before the deadline, you cannot take the money back on your own: the payee can refund you, or you can raise a dispute.

Once a dispute is open, **Reclaim** is no longer available, even after the deadline.

Last, [check the transaction](README.md#what-happens-when-you-confirm).
