import Slider from '../Components/Home/Slider';
import { bannerImgOne, bannerImgTwo, bannerImgThree, bannerImgFour, bannerImgFive} from "../assets/assets"
import Category from '../Components/Home/Category';
import ProductsSlider from '../Components/Home/ProductSlider';
import { ScrollRestoration } from 'react-router-dom';

const Home = () => {
    const sampleImage = [
        bannerImgOne,
        bannerImgTwo,
        bannerImgThree,
        bannerImgFour,
        bannerImgFive
    ]
    return (
        <div>
            <Slider images={sampleImage} />
            <div className='sml:-mt-28 mdl:-mt-60' ><Category /></div>
            <div><ProductsSlider /></div>
            <ScrollRestoration />
        </div>
    )
}

export default Home