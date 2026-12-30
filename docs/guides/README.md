# Escrow walkthroughs

One guide for each role in a deal:

- [Payer](payer.md): create, fund, release, dispute or reclaim
- [Payee](payee.md): check a deal, refund or dispute
- [Arbiter](arbiter.md): settle a dispute

The contracts and this console are unaudited. Use them on testnet only.

## Before you start

1. Install [Freighter](https://www.freighter.app/) and switch it to the network shown at the top of the console.
2. Select **Connect Freighter** and approve the request in Freighter.

If Freighter uses another network, the console says "Freighter is on a different Stellar network" and does not connect. Switch the network in Freighter and try again. The console never asks for your secret key.

## Find a deal

Under **Inspect an agreement**, enter the deal ID and select **Load deal**. You can do this without a wallet. The **Send an action** card then opens a tab named after the deal, for example **Deal #1**, with the actions for the connected wallet.

## Who can do what

| Deal status | Payer | Payee | Arbiter |
| :--- | :--- | :--- | :--- |
| Created | **Fund deal**, before the deadline | Waits | Waits |
| Funded | **Release to payee**, **Raise dispute**, and **Reclaim** after the deadline | **Refund to payer**, **Raise dispute** | Waits |
| Disputed | Waits | Waits | **Release to payee** or **Refund to payer** |
| Released, Refunded | Final | Final | Final |

A wallet that is not part of the deal can look at it but gets no actions. The contract checks the role and the status again, so hiding a button is not the only protection.

## The fee

The protocol fee is under **Protocol parameters**. It is taken only when the payee is paid, from the deal amount. A refund or a reclaim returns the full amount to the payer, without the protocol fee. Stellar's own transaction fees are separate.

## What happens when you confirm

Each action goes through four steps: Simulate, Sign, Submit and Confirm. Check the transaction in Freighter before you sign. If you decline, the console says that no funds moved.

After the last step you see the action with "confirmed" and a **Transaction hash**. To check it yourself:

1. Copy the hash with the button next to it.
2. Open [Stellar Expert for testnet](https://stellar.expert/explorer/testnet) and paste the hash into the search. The address is also `https://stellar.expert/explorer/testnet/tx/` followed by the hash.
3. Check that the transaction succeeded and that it called the contract ID shown in the console.

## Where the testnet contract ID comes from

`orinex-core` records its deployment in [`deployments/testnet.json`](https://github.com/Orinex-Soroban/orinex-core/blob/main/deployments/testnet.json). Whoever runs the console puts that `contract_id` in `PUBLIC_CONTRACT_ID`. A deployment can be replaced, so compare the file with **Contract ID** under **Protocol parameters**.

For the rules behind each action, see the [contract reference](https://github.com/Orinex-Soroban/orinex-core/blob/main/docs/contract-reference.md).
