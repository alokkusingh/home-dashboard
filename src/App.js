import React, { useState, useEffect } from 'react';
import './css/App.css';
import Home from './Home';
import { BrowserRouter as Router, Route, Switch } from 'react-router-dom';
import { GoogleLogin } from 'react-google-login';
import { gapi } from 'gapi-script';
import {aValidateSession, logout} from './utils/SessionUtils.js'

function App() {

   const [ profile, setProfile ] = useState([]);
   const [ userRole, setUserRole ] = useState(() => sessionStorage.getItem("USER_ROLE"));
   console.log("Loading App");

   const clientId = '391658724084-tkoc08taco4bbt5dpru2cdc0b97aa07p.apps.googleusercontent.com';
   useEffect(() => {
       const initClient = () => {
           gapi.client.init({
               clientId: clientId,
               scope: 'openid'
           });
       };
       gapi.load('client:auth2', initClient);
   }, []);

   const onSuccess = (res) => {
      const idToken = res.tokenObj.id_token;
      const userInfoHeaders = new Headers();
      userInfoHeaders.append("Authorization", "Bearer " + idToken);
      userInfoHeaders.append("X-Audit-Login", "true");

      fetch("/home/auth/google/validate/id-token", {
        method: 'POST',
        headers: userInfoHeaders,
        redirect: 'follow'
      })
        .then((response) => {
          if (!response.ok) {
            throw new Error("Unable to validate Google login");
          }
          return response.json();
        })
        .then((userInfo) => {
          if (userInfo.id !== undefined) {
            sessionStorage.setItem("ID_TOKEN", idToken);
            sessionStorage.setItem("USER_ROLE", userInfo.userRole || "");
            setUserRole(userInfo.userRole || "");
          }
        })
        .catch(error => console.error("Unable to load user role or record login audit", error));

      const exchangeHeaders = new Headers();
      exchangeHeaders.append("Authorization", "Bearer " + idToken);
      exchangeHeaders.append("grant-type", "token_exchange");
      exchangeHeaders.append("token-provider", "GOOGLE");
      // only for dev environment
      // exchangeHeaders.append("secure", "false");

      fetch("/home/auth/home/token/exchange", {
        method: 'POST',
        headers: exchangeHeaders,
        redirect: 'follow'
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.accessToken !== undefined) {
              setProfile(res.profileObj);
              localStorage.setItem("profile", JSON.stringify(res.profileObj));
            } else {
              alert(res.profileObj.name + " you are not authorize to access this page please contact Alok!");
              logOut();
            }
        })
        .catch(error => {
          console.log('error', error);
          logOut();
          alert("There was some error please try after sometime!");
        });
   };

    const onFailure = (err) => {
        sessionStorage.removeItem("ID_TOKEN");
        sessionStorage.removeItem("USER_ROLE");
        setUserRole(null);
        alert("Logged in Failed!");
        console.log('failed', err);
    };

    const logOut = () => {
        alert("Logging out!");
        setProfile(null);
        sessionStorage.removeItem("ID_TOKEN");
        sessionStorage.removeItem("USER_ROLE");
        setUserRole(null);
        localStorage.removeItem("profile");
        try {
          logout();
          gapi.auth2.getAuthInstance().disconnect();
        } catch(err) {
           console.log("Log Out Error");
         }
    };

    try {
       //alert("Going to Login!0"  + sessionStorage.getItem("ID_TOKEN"));
       //var loggedIn = sessionStorage.getItem("LOGGED_IN");
        if (aValidateSession() !== true) {
            console.log("Not Logged In!");
             return (<div className="center">
                 <img alt="Home Dashboard" src="/logo512.png" style={{ height: 100, width: 100 }} />
                 <br />
                 <br />
                 <GoogleLogin
                     clientId={clientId}
                     buttonText="Sign in with Google"
                     onSuccess={onSuccess}
                     onFailure={onFailure}
                     cookiePolicy={'single_host_origin'}
                     //isSignedIn={true}
                 />
             </div>)
        }
   } catch(error) {
      if (aValidateSession() !== true) {
        console.log("Not Logged In!");
        return <div className="center">
           <img alt="Home Dashboard" src="/logo512.png" style={{ height: 100, width: 100 }} />
           <br />
           <br />
           <GoogleLogin
               clientId={clientId}
               buttonText="Sign in with Google"
               onSuccess={onSuccess}
               onFailure={onFailure}
               cookiePolicy={'single_host_origin'}
               //isSignedIn={true}
           />
       </div>
     }
   }

    return (
        <Router>
          <Switch>
            <Route path='/' exact={true} render={
              (props) => <Home {...props} clientId={clientId} logOut={logOut} userRole={userRole} />}
            />
          </Switch>
        </Router>
    )
}

export default App;