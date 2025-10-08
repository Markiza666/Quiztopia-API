import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { 
    DynamoDBDocumentClient, 
    DeleteCommand, 
    GetCommand, 
    PutCommand, 
    QueryCommand, 
    UpdateCommand 
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});

export const docClient = DynamoDBDocumentClient.from(client);

export const TABLE_NAME = process.env.TABLE_NAME as string;

export { 
    DeleteCommand, 
    GetCommand, 
    PutCommand, 
    QueryCommand, 
    UpdateCommand 
}; 
