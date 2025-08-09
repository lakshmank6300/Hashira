/**
 * Catalog Placements Assignment - Solver (Auto-discovery version)
 * Language: JavaScript (Node.js)
 *
 * This script automatically finds and processes all .json files
 * in the same directory it is run from.
 */

const fs = require('fs');
const path =require('path');

/**
 * Parses a string value in a given base into a BigInt.
 * This function can handle large numbers and arbitrary bases.
 *
 * @param {string} stringValue The string representation of the number.
 * @param {number} base The base of the number (e.g., 2, 10, 16).
 * @returns {BigInt} The decoded number as a BigInt.
 */
function parseToBigInt(stringValue, base) {
    const bigIntBase = BigInt(base);
    let result = 0n;

    for (let i = 0; i < stringValue.length; i++) {
        const char = stringValue[i];
        // parseInt is used here only to get the decimal value of a single digit
        const digit = parseInt(char, base);
        if (isNaN(digit)) {
            throw new Error(`Invalid character '${char}' for base ${base}`);
        }
        result = result * bigIntBase + BigInt(digit);
    }
    return result;
}

/**
 * Finds the secret C (which is P(0)) using Lagrange Interpolation.
 *
 * @param {string} filePath The path to the input JSON file.
 * @returns {BigInt} The calculated secret, C.
 */
function findSecret(filePath) {
    // 1. Read and parse the input JSON file
    let data;
    try {
        const fileContent = fs.readFileSync(filePath, 'utf8');
        data = JSON.parse(fileContent);
    } catch (error) {
        throw new Error(`Failed to read or parse file: ${filePath}. Error: ${error.message}`);
    }

    // 2. Extract k and decode the points (x, y)
    const k = data.keys.k;
    const points = [];

    for (const key in data) {
        if (key !== 'keys') {
            const x = BigInt(key);
            const { base, value } = data[key];
            const y = parseToBigInt(value, parseInt(base));
            points.push({ x, y });
        }
    }
    
    // Sort points by x-coordinate to ensure a consistent selection
    points.sort((a, b) => (a.x < b.x ? -1 : 1));

    // 3. Select the first k points to define the polynomial
    const selectedPoints = points.slice(0, k);

    // 4. Calculate the secret C = P(0) using Lagrange Interpolation
    let secret = 0n;

    for (let j = 0; j < k; j++) {
        const xj = selectedPoints[j].x;
        const yj = selectedPoints[j].y;

        let lagrangeNumerator = 1n;
        let lagrangeDenominator = 1n;

        for (let i = 0; i < k; i++) {
            if (i === j) continue;
            const xi = selectedPoints[i].x;
            lagrangeNumerator *= xi;
            lagrangeDenominator *= (xj - xi);
        }

        const term = yj * lagrangeNumerator / lagrangeDenominator;
        secret += term;
    }

    return secret;
}

/**
 * Main execution function.
 * Automatically finds and processes all .json files in its directory.
 */
function main() {
    // __dirname is the directory where the script is located
    const currentDirectory = __dirname; 

    // Find all files in the current directory ending with .json
    const jsonFiles = fs.readdirSync(currentDirectory)
        .filter(file => file.endsWith('.json'));

    if (jsonFiles.length === 0) {
        console.error("No JSON test case files found in this directory.");
        console.error("Please place your .json files in the same folder as this script.");
        process.exit(1);
    }


    // Process each found JSON file
    for (const fileName of jsonFiles) {
        const filePath = path.join(currentDirectory, fileName);
        
        
        try {
            const secret = findSecret(filePath);
            console.log(`${secret.toString()}`);
        } catch (error) {
            console.error(`❌ Error processing ${fileName}: ${error.message}`);
        }
    }
}

// Run the script
main();