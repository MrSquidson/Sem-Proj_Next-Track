/* 

Traditionally this would be a PHP file or similar server-side-only executable 
Since we dont want the Client layer to interact with the server side layer. 
In our project we are pretending that this file is a PHP file and that the user 
is Authorized. Therefore we dont need any deeper authentication than the user and pass 

*/
import { pool } from '../db/connect.js'

const db = pool();

async function queryUserPerms(username, permission) {
    const userPermissionQuery = await db.query(`
        SELECT * 
        FROM user_perms up
        JOIN users u on u.user_id = up.user_id
        WHERE u.username = $1
        `, [username]);

    
        console.log(userPermissionQuery)

    /* const perms = userPermissionQuery.rows[0].permissions;
    const user_id = userPermissionQuery.rows[0].user_id; */

    const perms = 'temp';

    if (perms === `${permission}`) {
        console.log(`Userid: ${user_id} has permission: ${permission}`)
        return true;
    } else {
        return false;
    }
}

export async function loginUser(user, pass) {

    const userExists = await db.query(`
        SELECT username 
        FROM users 
        WHERE 
        EXISTS (
            SELECT username 
            FROM users 
            WHERE username = '${user}');`);

    if (userExists.rows > 0){
        throw new console.error("User doesn't exist in Database!");
    }

    /* 
        This would actually be a mathmatic challenge where the server is trying to calculate 
        a value with the hash that it has associated with the user! It's facinating stuff!
    */
    // Look up switch case statements here; https://www.w3schools.com/js/js_switch.asp
        switch(user){
        case 'FooBar':
            if (pass === '1234FooBar'){
                // Some code to resolve login!
                /* queryUserPerms is used here because we really shouldnt be hardcoding passwords! These should be hashed values in a database somewhere... */
                queryUserPerms(user, 'admin');
            }
            // Uh oh! Some code here to resolve wrong password!
        break;

        default: 
            // Logs you in as a default user... i cant be bothered to make up passwords for each user lol
            queryUserPerms(user, 'admin');
        break;
    }
}