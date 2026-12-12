export default {
  plugins:[{
    name:'external-native-sharp',
    resolveId(source){if(source==='sharp')return{id:source,external:true};return null;},
  }],
};
