export default function Header(){

    const current = new Date()

    return <div id="footer">
        <div className="content format">
            <ul className="list">
                <li><a href="/nukuchi">Ñukuchi</a></li>
                <li><a target="_blank" href="https://www.facebook.com/rimaymanta">Facebook</a></li>
            </ul>
            <br></br>
            <sub>{current.getFullYear()} Hatuk Runakunas.</sub>
        </div>
    </div>
}