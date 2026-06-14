


// import { GoogleGenAI } from "@google/genai";
// import readlineSync from 'readline-sync';
// import { exec } from "child_process";
// import { promisify } from "util";
// import os from 'os';

// const platform = os.platform();

// const asyncExecute = promisify(exec);

// const History = [];
// const ai = new GoogleGenAI({ apiKey: "AIzaSyCNlnBciyAVZNg0DPHRuRp9ZgnuXUfz1Ys" });


// //  Tool create karte hai, jo kisi bhi terminal/ shell command ko execute kar sakta hai

// async function executeCommand({command}) {
     
//     try{
//     const {stdout, stderr} = await asyncExecute(command);

//     if(stderr){
//         return `Error: ${stderr}`
//     }

//     return `Success: ${stdout} || Task executed completely`

//     }
//     catch(error){
      
//         return `Error: ${error}`
//     }
    
// }



// const executeCommandDeclaration = {
//     name: "executeCommand",
//     description:"Execute a single terminal/shell command. A command can be to create a folder, file, write on a file, edit the file or delete the file",
//     parameters:{
//         type:'OBJECT',
//         properties:{
//             command:{
//                 type:'STRING',
//                 description: 'It will be a single terminal command. Ex: "mkdir calculator"'
//             },
//         },
//         required: ['command']   
//     }

// }


// const availableTools = {
//    executeCommand
// }



// async function runAgent(userProblem) {

//     History.push({
//         role:'user',
//         parts:[{text:userProblem}]
//     });

   
//     while(true){
    
//    const response = await ai.models.generateContent({
//     model: "gemini-2.5-flash",
//     contents: History,
//     config: {
//         systemInstruction: `You are an Website builder expert. You have to create the frontend of the website by analysing the user Input.
//         You have access of tool, which can run or execute any shell or terminal command.
        
//         Current user operation system is: ${platform}
//         Give command to the user according to its operating system support.


//         <-- What is your job -->
//         1: Analyse the user query to see what type of website the want to build
//         2: Give them command one by one , step by step
//         3: Use available tool executeCommand

//         // Now you can give them command in following below
//         1: First create a folder, Ex: mkdir "calulator"
//         2: Inside the folder, create index.html , Ex: touch "calculator/index.html"
//         3: Then create style.css same as above
//         4: Then create script.js


//         5: Then write a code in html file
//         write a code inside the files of html,css and javacript then run the code error free

//         You have to provide the terminal or shell command to user, they will directly execute it this is powershell equivalent cat<<'EOF' >script.js

        
        
//         `,
//     tools: [{
//       functionDeclarations: [executeCommandDeclaration]
//     }],
//     },
//    });


//    if(response.functionCalls&&response.functionCalls.length>0){
    
//     console.log(response.functionCalls[0]);
//     const {name,args} = response.functionCalls[0];

//     const funCall =  availableTools[name];
//     const result = await funCall(args);

//     const functionResponsePart = {
//       name: name,
//       response: {
//         result: result,
//       },
//     };
   
//     // model 
//     History.push({
//       role: "model",
//       parts: [
//         {
//           functionCall: response.functionCalls[0],
//         },
//       ],
//     });

//     // result Ko history daalna

//     History.push({
//       role: "user",
//       parts: [
//         {
//           functionResponse: functionResponsePart,
//         },
//       ],
//     });
//    }
//    else{

//     History.push({
//         role:'model',
//         parts:[{text:response.text}]
//     })
//     console.log(response.text);
//     break;
//    }


//   }



// // 
// }


// async function main() {

//     console.log("I am a cursor: let's create a website");
//     const userProblem = readlineSync.question("Ask me anything--> ");
//     await runAgent(userProblem);
//     main();
// }

// main();








import { GoogleGenAI } from "@google/genai";
import readlineSync from 'readline-sync';

import * as dotenv from 'dotenv';

dotenv.config();
import { exec } from "child_process";
import { promisify } from "util";
import os from 'os';
import fs from 'fs'; // Import filesystem module for safe file writing

const platform = os.platform();
const asyncExecute = promisify(exec);

const History = [];




const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});
// ─────────────────────────────────────────────
// TOOL FUNCTIONS
// ─────────────────────────────────────────────

// Tool 1: Execute general terminal commands (like mkdir)
async function executeCommand({ command }) {
    try {
        const { stdout, stderr } = await asyncExecute(command);
        if (stderr) {
            return `Warning/Error: ${stderr}`;
        }
        return `Success: Command executed. Output: ${stdout}`;
    } catch (error) {
        return `Error executing command: ${error.message}`;
    }
}

// Tool 2: Dedicated safe tool for writing code inside files
async function writeFile({ filePath, content }) {
    try {
        // Ensure directory exists if path includes subfolders
        const dir = filePath.substring(0, filePath.lastIndexOf('/'));
        if (dir && !fs.existsSync(dir)){
            fs.mkdirSync(dir, { recursive: true });
        }
        
        fs.writeFileSync(filePath, content, 'utf8');
        return `Success: Written content to ${filePath} successfully.`;
    } catch (error) {
        return `Error writing file: ${error.message}`;
    }
}

// ─────────────────────────────────────────────
// TOOL DECLARATIONS
// ─────────────────────────────────────────────

const executeCommandDeclaration = {
    name: "executeCommand",
    description: "Execute a single terminal/shell command like creating directories (mkdir). Do NOT use this tool to write content into files.",
    parameters: {
        type: 'OBJECT',
        properties: {
            command: {
                type: 'STRING',
                description: 'A single terminal command. Ex: "mkdir calculator"'
            },
        },
        required: ['command']   
    }
};

const writeFileDeclaration = {
    name: "writeFile",
    description: "Create a new file or overwrite an existing file with complete multi-line string content (HTML, CSS, JS code).",
    parameters: {
        type: 'OBJECT',
        properties: {
            filePath: {
                type: 'STRING',
                description: 'The relative path of the file to create/write. Ex: "calculator/index.html" or "index.html"'
            },
            content: {
                type: 'STRING',
                description: 'The full code or text contents to write inside the file.'
            }
        },
        required: ['filePath', 'content']
    }
};

const availableTools = {
   executeCommand,
   writeFile
};

// ─────────────────────────────────────────────
// AGENT ENGINE
// ─────────────────────────────────────────────

async function runAgent(userProblem) {
    History.push({
        role: 'user',
        parts: [{ text: userProblem }]
    });

    while (true) {
        const response = await ai.models.generateContent({
            model: "gemini-2.0-flash-exp",
            contents: History,
            config: {
                systemInstruction: `You are an expert Frontend Website Builder Agent. Your job is to completely build frontend applications based on user prompts.
                
                Current OS: ${platform}. 
                
                Guidelines:
                1. Plan out what project directory layout you need.
                2. Use 'executeCommand' to create folders (e.g., mkdir project_name).
                3. Use 'writeFile' to create files AND write code inside them (index.html, style.css, script.js). Never pass empty contents to writeFile.
                4. Fill the files with robust, beautiful, complete modern HTML, CSS, and vanilla JS code. Do not write placeholders.
                5. Do multiple tool calls step-by-step until the website features requested are fully built.
                6. When done, output a final textual message to the user explaining what you built.`,
                tools: [{
                    functionDeclarations: [executeCommandDeclaration, writeFileDeclaration]
                }],
            },
        });

        // Safe extraction of function calls using the official SDK format
        const functionCalls = response.functionCalls;

        if (functionCalls && functionCalls.length > 0) {
            const call = functionCalls[0];
            const { name, args } = call;

            console.log(`\n⚙️ AI requested tool [${name}] with args:`, JSON.stringify(args));

            const toolFunc = availableTools[name];
            let result;
            if (toolFunc) {
                result = await toolFunc(args);
            } else {
                result = `Error: Tool ${name} is not found on the agent system.`;
            }

            console.log(`🏁 Tool Output: ${result}`);

            // 1. Record the model's action into history
            History.push({
                role: "model",
                parts: [{ functionCall: call }],
            });

            // 2. Feed the execution result back into history
            History.push({
                role: "user",
                parts: [{
                    functionResponse: {
                        name: name,
                        response: { result: result }
                    }
                }],
            });
        } 
        else {
            // No more tools needed; model returns final text answer
            console.log(`\n🤖 AI: ${response.text}`);
            
            History.push({
                role: 'model',
                parts: [{ text: response.text }]
            });
            break; 
        }
    }
}

// ─────────────────────────────────────────────
// MAIN LOOP
// ─────────────────────────────────────────────

async function main() {
    console.log("\n💻 I am an AI Agent: Let's create a functional website!");
    
    // Using a simple while loop instead of infinite self-recursion to prevent stack overflows
    while (true) {
        const userProblem = readlineSync.question("\nTell me what to build ---> ");
        if (userProblem.toLowerCase() === 'exit') break;
        
        await runAgent(userProblem);
    }
}

main();

