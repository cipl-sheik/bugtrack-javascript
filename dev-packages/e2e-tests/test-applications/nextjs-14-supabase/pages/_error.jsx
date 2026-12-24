import * as BugTrack from '@bugtrack/nextjs';
import Error from 'next/error';

const CustomErrorComponent = props => {
  return <Error statusCode={props.statusCode} />;
};

CustomErrorComponent.getInitialProps = async contextData => {
  // In case this is running in a serverless function, await this in order to give BugTrack
  // time to send the error before the lambda exits
  await BugTrack.captureUnderscoreErrorException(contextData);

  // This will contain the status code of the response
  return Error.getInitialProps(contextData);
};

export default CustomErrorComponent;
