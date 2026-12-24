import { courseWorker } from './index'

export default courseWorker(async request => new URL(request.url).hostname === 'localhost')
