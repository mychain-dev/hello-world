// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract Greeting {
    string public message = "Hello, World!";

    function greet(string calldata name) external {
        message = string.concat("Hello, ", name, "!");
    }

    function readFrom(address other) external view returns (string memory) {
        return Greeting(other).message();
    }
}
