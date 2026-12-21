import { createApp } from 'vue';
import { VisuallyJsPlugin } from '@visuallyjs/browser-ui-vue';
import App from './App.jsx';
import './index.css';
createApp(App, {
  url: '/dataset.json'
}).use(VisuallyJsPlugin).mount('#root');
