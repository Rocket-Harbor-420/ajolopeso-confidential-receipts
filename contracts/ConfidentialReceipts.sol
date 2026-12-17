// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, ebool, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @notice Experimental confidential invoice comparison. Reports are attestations, not token transfers.
contract ConfidentialReceipts is ZamaMultiChainConfig {
    struct Invoice {
        address merchant;
        address payer;
        bool reported;
        euint64 expected;
        euint64 claimed;
        ebool matches;
    }

    uint256 public nextId = 1;
    mapping(uint256 => Invoice) private invoices;
    event InvoiceCreated(uint256 indexed id, address indexed merchant, address indexed payer);
    event ReportSubmitted(uint256 indexed id);

    function createInvoice(address payer, externalEuint64 amount, bytes calldata proof) external returns (uint256 id) {
        require(payer != address(0) && payer != msg.sender, "invalid payer");
        euint64 expected = FHE.fromExternal(amount, proof);
        FHE.allowThis(expected);
        FHE.allow(expected, msg.sender);
        FHE.allow(expected, payer);
        id = nextId++;
        Invoice storage invoice = invoices[id];
        invoice.merchant = msg.sender;
        invoice.payer = payer;
        invoice.expected = expected;
        emit InvoiceCreated(id, msg.sender, payer);
    }

    function submitReport(uint256 id, externalEuint64 amount, bytes calldata proof) external {
        Invoice storage invoice = invoices[id];
        require(invoice.merchant != address(0), "unknown invoice");
        require(msg.sender == invoice.payer, "not payer");
        require(!invoice.reported, "already reported");
        euint64 claimed = FHE.fromExternal(amount, proof);
        ebool matches = FHE.eq(invoice.expected, claimed);
        FHE.allowThis(claimed);
        FHE.allow(claimed, invoice.merchant);
        FHE.allow(claimed, invoice.payer);
        FHE.allowThis(matches);
        FHE.allow(matches, invoice.merchant);
        FHE.allow(matches, invoice.payer);
        invoice.claimed = claimed;
        invoice.matches = matches;
        invoice.reported = true;
        emit ReportSubmitted(id);
    }

    function readInvoice(uint256 id) external view returns (address merchant, address payer, bool reported, euint64 expected, euint64 claimed, ebool matches) {
        Invoice storage invoice = invoices[id];
        require(invoice.merchant != address(0), "unknown invoice");
        require(msg.sender == invoice.merchant || msg.sender == invoice.payer, "not participant");
        return (invoice.merchant, invoice.payer, invoice.reported, invoice.expected, invoice.claimed, invoice.matches);
    }
}
