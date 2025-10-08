import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { 
    DynamoDBDocumentClient, 
    GetCommand, 
    PutCommand, 
    QueryCommand, 
    UpdateCommand,
    DeleteCommand
} from '@aws-sdk/lib-dynamodb';

const tableName = process.env.TABLE_NAME; 

if (!tableName) {
    throw new Error("FATAL ERROR: TABLE_NAME environment variable is not set or is empty!"); 
}
export const TABLE_NAME = tableName as string; 

const client = new DynamoDBClient({});
export const docClient = DynamoDBDocumentClient.from(client);

export {  
    GetCommand, 
    PutCommand, 
    QueryCommand, 
    UpdateCommand,
    DeleteCommand
};
